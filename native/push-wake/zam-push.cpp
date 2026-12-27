// Windows push (WNS) for a Zam that is quit. Windows starts this exe for each
// push, because it is the exe that registered (electron/windowsPush.cjs runs
// it with "register").
//
//   zam-push register <entra object id> <pipe> <command line>
//       Prints {"uri"} or {"error","code"}. The pipe and the command
//       line are kept in the registry for the pushes to come.
//   zam-push unregister
//   ----WindowsAppRuntimePushServer:-Payload:"<percent-encoded>"
//       A push. Hands it to the running Zam over its pipe, else starts the
//       command line and hands it over once the pipe is there. Must stay
//       cheap: it runs for every push while Zam is open too, so it does not
//       load the Windows App Runtime.

#include <windows.h>
#include <shellapi.h>
#include <string>
#include <vector>

#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Foundation.Collections.h>
#include <winrt/Microsoft.Windows.PushNotifications.h>
#include <MddBootstrap.h>

namespace push = winrt::Microsoft::Windows::PushNotifications;

static const wchar_t *KEY = L"Software\\moe.crafty.matrix\\Push";
static const UINT32 RUNTIME_1_8 = 0x00010008;
static const int START_TRIES = 3;
static const DWORD START_WAIT_MS = 20000;

static void print(std::string const &line)
{
    DWORD n;
    std::string s = line + "\n";
    WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), s.data(), (DWORD)s.size(), &n, nullptr);
}

static int fail(const char *error, HRESULT hr)
{
    char line[96];
    sprintf_s(line, "{\"error\":\"%s\",\"code\":\"0x%08lx\"}", error, (unsigned long)hr);
    print(line);
    return 1;
}

static bool save(const wchar_t *name, std::wstring const &value)
{
    return RegSetKeyValueW(HKEY_CURRENT_USER, KEY, name, REG_SZ, value.c_str(),
                           (DWORD)((value.size() + 1) * sizeof(wchar_t))) == ERROR_SUCCESS;
}

static std::wstring load(const wchar_t *name)
{
    DWORD bytes = 0;
    if (RegGetValueW(HKEY_CURRENT_USER, KEY, name, RRF_RT_REG_SZ, nullptr, nullptr, &bytes))
        return L"";
    std::wstring value(bytes / sizeof(wchar_t), L'\0');
    if (RegGetValueW(HKEY_CURRENT_USER, KEY, name, RRF_RT_REG_SZ, nullptr, value.data(), &bytes))
        return L"";
    value.resize(wcslen(value.c_str()));
    return value;
}

// --- A push ---------------------------------------------------------------

static int hex(wchar_t c)
{
    if (c >= L'0' && c <= L'9') return c - L'0';
    if (c >= L'a' && c <= L'f') return c - L'a' + 10;
    if (c >= L'A' && c <= L'F') return c - L'A' + 10;
    return -1;
}

/** The UTF-8 payload in our own command line, or "" when there is none. */
static std::string payload(std::wstring const &cmd)
{
    const std::wstring mark = L"-Payload:";
    size_t i = cmd.find(mark);
    if (i == std::wstring::npos) return "";
    std::string out;
    for (i += mark.size(); i < cmd.size(); i++)
    {
        wchar_t c = cmd[i];
        if (c == L'"') continue;
        if (c == L'%' && i + 2 < cmd.size() && hex(cmd[i + 1]) >= 0 && hex(cmd[i + 2]) >= 0)
        {
            out += (char)(hex(cmd[i + 1]) * 16 + hex(cmd[i + 2]));
            i += 2;
        }
        else if (c < 0x80)
            out += (char)c;
    }
    return out;
}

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

static int onPush(std::string const &body)
{
    std::wstring name = load(L"Pipe"), command = load(L"Command");
    if (body.empty() || name.empty() || command.empty()) return 1;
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
        if (!CreateProcessW(nullptr, line.data(), nullptr, nullptr, FALSE, 0, nullptr, nullptr, &si, &pi))
            return 1;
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

// --- Registration ---------------------------------------------------------

/** Windows refuses Register and UnregisterAll without a handler. Zam is
 *  running whenever this is, so a push that lands here is not needed. */
static push::PushNotificationManager attach()
{
    auto manager = push::PushNotificationManager::Default();
    manager.PushReceived([](auto &&, push::PushNotificationReceivedEventArgs const &) {});
    manager.Register();
    return manager;
}

static int registerPush(std::wstring const &objectId, std::wstring const &pipe, std::wstring const &command)
{
    GUID id;
    HRESULT hr = CLSIDFromString((L"{" + objectId + L"}").c_str(), &id);
    if (FAILED(hr)) return fail("FAILED", hr);
    if (!push::PushNotificationManager::IsSupported()) return fail("UNSUPPORTED", E_NOTIMPL);
    if (!save(L"Pipe", pipe) || !save(L"Command", command)) return fail("FAILED", E_ACCESSDENIED);
    winrt::guid remote;
    memcpy(&remote, &id, sizeof id);
    auto manager = attach();
    auto result = manager.CreateChannelAsync(remote).get();
    // Only this process signs off; pushes keep starting the exe. Leaving
    // without it left Windows' push process calling into a dead one, and it
    // crashed now and then, losing pushes until something started it again.
    manager.Unregister();
    if (result.Status() != push::PushNotificationChannelStatus::CompletedSuccess)
        return fail("CHANNEL", result.ExtendedError());
    // A URI has no character JSON would need escaped.
    print("{\"uri\":\"" + winrt::to_string(result.Channel().Uri().AbsoluteUri()) + "\"}");
    return 0;
}

int WINAPI wWinMain(HINSTANCE, HINSTANCE, PWSTR, int)
{
    int argc = 0;
    LPWSTR *argv = CommandLineToArgvW(GetCommandLineW(), &argc);
    std::vector<std::wstring> args(argv, argv + argc);
    LocalFree(argv);
    const std::wstring mode = argc > 1 ? args[1] : L"";

    if (mode.rfind(L"----WindowsAppRuntimePushServer", 0) == 0)
        return onPush(payload(GetCommandLineW()));

    const bool adding = mode == L"register" && argc == 5;
    if (!adding && mode != L"unregister") return 2;
    // Whatever Windows says below, a push must not start Zam any more.
    if (!adding) RegDeleteTreeW(HKEY_CURRENT_USER, KEY);

    winrt::init_apartment();
    PACKAGE_VERSION any{};
    HRESULT hr = MddBootstrapInitialize2(RUNTIME_1_8, L"", any, MddBootstrapInitializeOptions_None);
    if (FAILED(hr)) return fail("NO_RUNTIME", hr);
    int code = 0;
    try
    {
        if (adding)
            code = registerPush(args[2], args[3], args[4]);
        else
            attach().UnregisterAll();
    }
    catch (winrt::hresult_error const &e)
    {
        code = fail("FAILED", e.code());
    }
    MddBootstrapShutdown();
    return code;
}
