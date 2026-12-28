// Windows push (WNS) for a Zam that is quit. A small process that waits for
// pushes, because Windows only starts packaged apps for one. Run by
// electron/windowsPush.cjs, and at login.
//
//   zam-push register <pipe> <entra object id> <command line> [login]
//       Prints {"uri"} or {"error","code"}. "login" also has Windows start the
//       listener at login.
//   zam-push listen <pipe>
//       Waits for pushes until unregistered. Hands each to the running Zam over
//       its pipe, else starts the command line and hands it over once the pipe
//       is there. A second one for the same pipe leaves at once.
//   zam-push unregister [pipe]
//       That one, or every one.
//   zam-push retext <app user model id> <toast tag> <toast group>
//       Sets the text of {more} in that toast to what comes in on stdin (UTF-8),
//       leaving a reply being typed into it alone. Exits with 0 when it did.
//       Electron can only replace a toast.
//
// The PushNotifications_ functions come from Microsoft.Internal.FrameworkUdk.dll,
// which Microsoft ships with the Windows App SDK for its own push component
// (dev/PushNotifications in microsoft/WindowsAppSDK). They are undocumented, and
// using them directly saves installing the 107 MB runtime. The DLL beside this
// exe is a pinned version, and only this process loads it.

#include <windows.h>
#include <inspectable.h>
#include <shellapi.h>
#include <userenv.h>
#include <windows.foundation.collections.h>
#include <windows.ui.notifications.h>
#include <wrl/client.h>
#include <wrl/wrappers/corewrappers.h>
#include <cstdio>
#include <deque>
#include <mutex>
#include <string>
#include <vector>

// One subkey per pipe, so per profile.
static const std::wstring KEY = L"Software\\moe.crafty.matrix\\Push";
static const wchar_t *RUN_KEY = L"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
static const wchar_t *RUN_NAME = L"Zam notifications";
static const int START_TRIES = 3;
static const DWORD START_WAIT_MS = 20000;
static const DWORD STOP_WAIT_MS = 5000;

static int fail(const char *error, HRESULT hr)
{
    printf("{\"error\":\"%s\",\"code\":\"0x%08lx\"}\n", error, (unsigned long)hr);
    return 1;
}

static bool save(std::wstring const &key, const wchar_t *name, std::wstring const &value)
{
    return RegSetKeyValueW(HKEY_CURRENT_USER, key.c_str(), name, REG_SZ, value.c_str(),
                           (DWORD)((value.size() + 1) * sizeof(wchar_t))) == ERROR_SUCCESS;
}

static std::wstring load(std::wstring const &key, const wchar_t *name)
{
    DWORD bytes = 0;
    if (RegGetValueW(HKEY_CURRENT_USER, key.c_str(), name, RRF_RT_REG_SZ, nullptr, nullptr, &bytes))
        return L"";
    std::wstring value(bytes / sizeof(wchar_t), L'\0');
    if (RegGetValueW(HKEY_CURRENT_USER, key.c_str(), name, RRF_RT_REG_SZ, nullptr, value.data(), &bytes))
        return L"";
    value.resize(wcslen(value.c_str()));
    return value;
}

static std::wstring keyOf(std::wstring const &pipe) { return KEY + L"\\" + pipe; }

// --- A push ---------------------------------------------------------------

/** Give the push to a running Zam. False when none is listening. */
static bool deliver(std::wstring const &pipe, std::string const &body)
{
    for (int i = 0; i < 20; i++)
    {
        HANDLE h = CreateFileW(pipe.c_str(), GENERIC_WRITE, 0, nullptr, OPEN_EXISTING,
                               SECURITY_SQOS_PRESENT | SECURITY_ANONYMOUS, nullptr);
        if (h != INVALID_HANDLE_VALUE)
        {
            DWORD n;
            bool ok = WriteFile(h, body.data(), (DWORD)body.size(), &n, nullptr) && n == body.size();
            // Closing first could drop what Zam has not read yet.
            if (ok) FlushFileBuffers(h);
            CloseHandle(h);
            return ok;
        }
        if (GetLastError() != ERROR_PIPE_BUSY) return false;
        WaitNamedPipeW(pipe.c_str(), 250);
    }
    return false;
}

static int onPush(std::wstring const &name, std::string const &body)
{
    // Read anew: an update may have changed it.
    std::wstring command = load(keyOf(name), L"Command");
    if (command.empty()) return 1;
    std::wstring pipe = L"\\\\.\\pipe\\" + name;
    if (deliver(pipe, body)) return 0;
    // Only an unread count moved: nothing to start Zam for.
    if (body.find("\"event_id\"") == std::string::npos) return 0;

    // More than once: a Zam that is just quitting still holds its single
    // instance lock, and the new one leaves at once.
    for (int i = 0; i < START_TRIES; i++)
    {
        STARTUPINFOW si{sizeof(si)};
        PROCESS_INFORMATION pi{};
        std::vector<wchar_t> line(command.begin(), command.end());
        line.push_back(0);
        // A fresh environment, not the one of the Zam that started us.
        HANDLE token = nullptr;
        void *env = nullptr;
        if (OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY | TOKEN_DUPLICATE, &token))
        {
            if (!CreateEnvironmentBlock(&env, token, FALSE)) env = nullptr;
            CloseHandle(token);
        }
        BOOL started = CreateProcessW(nullptr, line.data(), nullptr, nullptr, FALSE,
                                      CREATE_UNICODE_ENVIRONMENT, env, nullptr, &si, &pi);
        if (env) DestroyEnvironmentBlock(env);
        if (!started) return 1;
        CloseHandle(pi.hThread);
        ULONGLONG until = GetTickCount64() + START_WAIT_MS;
        bool gone = false;
        while (!gone && GetTickCount64() < until)
        {
            gone = WaitForSingleObject(pi.hProcess, 100) == WAIT_OBJECT_0;
            if (deliver(pipe, body))
            {
                CloseHandle(pi.hProcess);
                return 0;
            }
        }
        CloseHandle(pi.hProcess);
        if (!gone) return 1;
        Sleep(1000);
    }
    return 1;
}

// --- Windows' push platform -----------------------------------------------

static struct
{
    HRESULT(__stdcall *add)(PCWSTR app, GUID remote);
    HRESULT(__stdcall *remove)(PCWSTR app);
    HRESULT(__stdcall *channel)(PCWSTR app, GUID remote, HRESULT *result, PWSTR *id, PWSTR *uri, INT64 *expires);
    HRESULT(__stdcall *listen)(PCWSTR app, IUnknown *sink);
    HRESULT(__stdcall *deafen)(PCWSTR app);
} wpn;

static bool loadPlatform()
{
    HMODULE dll = LoadLibraryExW(L"Microsoft.Internal.FrameworkUdk.dll", nullptr,
                                 LOAD_LIBRARY_SEARCH_APPLICATION_DIR | LOAD_LIBRARY_SEARCH_SYSTEM32);
    if (!dll) return false;
    auto get = [&](auto &fn, const char *name) {
        fn = reinterpret_cast<std::decay_t<decltype(fn)>>(GetProcAddress(dll, name));
        return fn != nullptr;
    };
    return get(wpn.add, "PushNotifications_RegisterFullTrustApplication") &&
           get(wpn.remove, "PushNotifications_UnregisterFullTrustApplication") &&
           get(wpn.channel, "PushNotifications_CreateChannelWithRemoteIdentifier") &&
           get(wpn.listen, "PushNotifications_RegisterNotificationSinkForFullTrustApplication") &&
           get(wpn.deafen, "PushNotifications_UnregisterNotificationSinkForFullTrustApplication");
}

/** Microsoft's INotificationListener. */
struct Listener : IInspectable
{
    std::mutex lock;
    std::deque<std::string> waiting;
    HANDLE arrived = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    IUnknown *marshaler = nullptr;

    HRESULT __stdcall QueryInterface(REFIID iid, void **out) override
    {
        static const IID agile = {0x94ea2b94, 0xe9cc, 0x49e0, {0xc0, 0xff, 0xee, 0x64, 0xca, 0x8f, 0x5b, 0x90}};
        if (iid == IID_IMarshal && marshaler) return marshaler->QueryInterface(iid, out);
        const bool ours = iid == IID_IUnknown || iid == IID_IInspectable || iid == agile;
        *out = ours ? this : nullptr;
        return ours ? S_OK : E_NOINTERFACE;
    }
    // Lives as long as the process.
    ULONG __stdcall AddRef() override { return 2; }
    ULONG __stdcall Release() override { return 1; }
    HRESULT __stdcall GetIids(ULONG *count, IID **iids) override
    {
        *count = 0;
        *iids = nullptr;
        return S_OK;
    }
    HRESULT __stdcall GetRuntimeClassName(HSTRING *name) override
    {
        *name = nullptr;
        return S_OK;
    }
    HRESULT __stdcall GetTrustLevel(TrustLevel *level) override
    {
        *level = BaseTrust;
        return S_OK;
    }
    /** Only queued: Windows waits for this to return. */
    virtual HRESULT __stdcall OnRawNotificationReceived(unsigned int length, BYTE *payload, HSTRING)
    {
        try
        {
            std::lock_guard<std::mutex> hold(lock);
            waiting.emplace_back(reinterpret_cast<char *>(payload), length);
        }
        catch (...)
        {
            return E_OUTOFMEMORY;
        }
        SetEvent(arrived);
        return S_OK;
    }
    bool next(std::string &body)
    {
        std::lock_guard<std::mutex> hold(lock);
        if (waiting.empty()) return false;
        body = std::move(waiting.front());
        waiting.pop_front();
        return true;
    }
};

static std::wstring mutexOf(std::wstring const &pipe) { return L"Local\\" + pipe + L"-listener"; }
static std::wstring stopOf(std::wstring const &pipe) { return L"Local\\" + pipe + L"-stop"; }
static std::wstring againOf(std::wstring const &pipe) { return L"Local\\" + pipe + L"-again"; }

static int listenFor(std::wstring const &pipe)
{
    HANDLE only = CreateMutexW(nullptr, TRUE, mutexOf(pipe).c_str());
    if (!only || GetLastError() == ERROR_ALREADY_EXISTS) return 0;
    HANDLE stop = CreateEventW(nullptr, TRUE, FALSE, stopOf(pipe).c_str());
    HANDLE again = CreateEventW(nullptr, FALSE, FALSE, againOf(pipe).c_str());
    const std::wstring app = load(keyOf(pipe), L"App");
    if (!stop || !again || app.empty() || !loadPlatform()) return 1;
    static Listener listener;
    CoCreateFreeThreadedMarshaler(&listener, &listener.marshaler);
    // At login the push service may not be up yet.
    HRESULT hr = E_FAIL;
    for (int i = 0; i < 30; i++)
    {
        hr = wpn.listen(app.c_str(), &listener);
        if (SUCCEEDED(hr)) break;
        if (WaitForSingleObject(stop, 2000) == WAIT_OBJECT_0) return 0;
    }
    if (FAILED(hr)) return 1;
    HANDLE wait[] = {stop, again, listener.arrived};
    for (;;)
    {
        const DWORD what = WaitForMultipleObjects(3, wait, FALSE, INFINITE);
        if (what == WAIT_OBJECT_0 + 1)
            wpn.listen(app.c_str(), &listener);
        else if (what != WAIT_OBJECT_0 + 2)
            break;
        for (std::string body; listener.next(body);) onPush(pipe, body);
    }
    wpn.deafen(app.c_str());
    return 0;
}

static int registerPush(std::wstring const &pipe, std::wstring const &objectId, std::wstring const &command, bool atLogin)
{
    GUID remote;
    HRESULT hr = CLSIDFromString((L"{" + objectId + L"}").c_str(), &remote);
    if (FAILED(hr)) return fail("FAILED", hr);
    if (!loadPlatform()) return fail("UNSUPPORTED", HRESULT_FROM_WIN32(GetLastError()));
    const std::wstring key = keyOf(pipe);
    std::wstring app = load(key, L"App");
    if (app.empty())
    {
        GUID id;
        wchar_t text[40];
        if (FAILED(hr = CoCreateGuid(&id))) return fail("FAILED", hr);
        StringFromGUID2(id, text, 40);
        app = text;
    }
    if (!save(key, L"App", app) || !save(key, L"Command", command)) return fail("FAILED", E_ACCESSDENIED);
    if (atLogin)
    {
        wchar_t exe[MAX_PATH * 4];
        const DWORD n = GetModuleFileNameW(nullptr, exe, MAX_PATH * 4);
        if (n && n < MAX_PATH * 4)
            save(RUN_KEY, RUN_NAME, L"\"" + std::wstring(exe) + L"\" listen " + pipe);
    }
    if (FAILED(hr = wpn.add(app.c_str(), remote))) return fail("FAILED", hr);
    HRESULT result = E_FAIL;
    PWSTR id = nullptr, uri = nullptr;
    INT64 expires = 0;
    hr = wpn.channel(app.c_str(), remote, &result, &id, &uri, &expires);
    if (SUCCEEDED(hr)) hr = result;
    // Asking for a channel, even the same one again, disconnects the listener.
    if (HANDLE again = OpenEventW(EVENT_MODIFY_STATE, FALSE, againOf(pipe).c_str()))
    {
        SetEvent(again);
        CloseHandle(again);
    }
    if (FAILED(hr) || !uri) return fail("CHANNEL", hr);
    // A URI has no character JSON would need escaped.
    printf("{\"uri\":\"%ls\"}\n", uri);
    return 0;
}

static void unregisterPush(std::wstring const &pipe)
{
    const std::wstring key = keyOf(pipe), app = load(key, L"App");
    // First of all, so that no push can start Zam any more.
    RegDeleteTreeW(HKEY_CURRENT_USER, key.c_str());
    if (load(RUN_KEY, RUN_NAME).find(L" listen " + pipe) != std::wstring::npos)
        RegDeleteKeyValueW(HKEY_CURRENT_USER, RUN_KEY, RUN_NAME);
    if (HANDLE stop = OpenEventW(EVENT_MODIFY_STATE, FALSE, stopOf(pipe).c_str()))
    {
        SetEvent(stop);
        CloseHandle(stop);
        // Until it is gone, for an uninstaller about to delete the exe.
        if (HANDLE only = OpenMutexW(SYNCHRONIZE, FALSE, mutexOf(pipe).c_str()))
        {
            WaitForSingleObject(only, STOP_WAIT_MS);
            CloseHandle(only);
        }
    }
    if (!app.empty() && loadPlatform()) wpn.remove(app.c_str());
}

// --- The text of a toast --------------------------------------------------

static int retext(std::wstring const &app, std::wstring const &tag, std::wstring const &group)
{
    using namespace ABI::Windows::UI::Notifications;
    using Microsoft::WRL::ComPtr;
    using Microsoft::WRL::Wrappers::HString;
    using Microsoft::WRL::Wrappers::HStringReference;

    std::string body;
    char part[4096];
    DWORD n = 0;
    HANDLE in = GetStdHandle(STD_INPUT_HANDLE);
    while (ReadFile(in, part, sizeof(part), &n, nullptr) && n) body.append(part, n);
    std::wstring text(MultiByteToWideChar(CP_UTF8, 0, body.data(), (int)body.size(), nullptr, 0), L'\0');
    MultiByteToWideChar(CP_UTF8, 0, body.data(), (int)body.size(), text.data(), (int)text.size());

    HString id, tagText, groupText, value;
    if (FAILED(id.Set(app.c_str(), (unsigned)app.size())) || FAILED(tagText.Set(tag.c_str(), (unsigned)tag.size())) ||
        FAILED(groupText.Set(group.c_str(), (unsigned)group.size())) ||
        FAILED(value.Set(text.c_str(), (unsigned)text.size())))
        return 1;

    ComPtr<IInspectable> made;
    ComPtr<INotificationData> data;
    ComPtr<ABI::Windows::Foundation::Collections::IMap<HSTRING, HSTRING>> values;
    boolean replaced;
    if (FAILED(RoActivateInstance(HStringReference(RuntimeClass_Windows_UI_Notifications_NotificationData).Get(), &made)) ||
        FAILED(made.As(&data)) || FAILED(data->get_Values(&values)) ||
        FAILED(values->Insert(HStringReference(L"more").Get(), value.Get(), &replaced)))
        return 1;

    ComPtr<IToastNotificationManagerStatics> manager;
    ComPtr<IToastNotifier> notifier;
    ComPtr<IToastNotifier2> updater;
    NotificationUpdateResult result = NotificationUpdateResult_Failed;
    if (FAILED(RoGetActivationFactory(HStringReference(RuntimeClass_Windows_UI_Notifications_ToastNotificationManager).Get(),
                                      IID_PPV_ARGS(&manager))) ||
        FAILED(manager->CreateToastNotifierWithId(id.Get(), &notifier)) || FAILED(notifier.As(&updater)) ||
        FAILED(updater->UpdateWithTagAndGroup(data.Get(), tagText.Get(), groupText.Get(), &result)))
        return 1;
    return result == NotificationUpdateResult_Succeeded ? 0 : 1;
}

int WINAPI wWinMain(HINSTANCE, HINSTANCE, PWSTR, int)
{
    int argc = 0;
    LPWSTR *argv = CommandLineToArgvW(GetCommandLineW(), &argc);
    std::vector<std::wstring> args(argv, argv + argc);
    LocalFree(argv);
    const std::wstring mode = argc > 1 ? args[1] : L"";
    if (FAILED(CoInitializeEx(nullptr, COINIT_MULTITHREADED))) return 1;

    int code = 2;
    if (mode == L"listen" && argc == 3)
        code = listenFor(args[2]);
    else if (mode == L"register" && argc >= 5)
        code = registerPush(args[2], args[3], args[4], argc > 5 && args[5] == L"login");
    else if (mode == L"retext" && argc == 5)
        code = retext(args[2], args[3], args[4]);
    else if (mode == L"unregister")
    {
        std::vector<std::wstring> pipes(args.begin() + 2, args.end());
        if (pipes.empty())
        {
            HKEY all;
            wchar_t name[256];
            DWORD size = 256;
            if (!RegOpenKeyExW(HKEY_CURRENT_USER, KEY.c_str(), 0, KEY_READ, &all))
            {
                for (DWORD i = 0; !RegEnumKeyExW(all, i, name, &size, nullptr, nullptr, nullptr, nullptr); i++, size = 256)
                    pipes.push_back(name);
                RegCloseKey(all);
            }
        }
        for (auto const &pipe : pipes) unregisterPush(pipe);
        code = 0;
    }
    fflush(stdout);
    // Not a return: the platform's own threads may still be about.
    ExitProcess(code);
}
