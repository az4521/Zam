<script lang="ts">
    import { onMount, tick } from "svelte";
    import Select from "$lib/components/ui/Select.svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import { t } from "$lib/i18n";
    import type { MessageKey } from "$lib/i18n";
    import { downloadObjectUrl, revokeLater } from "$lib/utils/saveFile";
    import {
        TEST_CLIPS,
        clipPassed,
        describeResult,
        playTestClip,
        type ClipResult,
    } from "$lib/utils/videoPathTest";

    // Switches for the GPU and video path that a tester can try without a new
    // release (electron/gpuDebug.cjs). The names are the driver's and Chromium's
    // own, so they are shown as they are. All of it applies on the next start.
    const debug = window.desktop?.gpu?.debug;
    type State = Awaited<ReturnType<NonNullable<typeof debug>["get"]>>;

    const GROUPS: [string, MessageKey][] = [
        ["driver", "gpuExperiments.driver"],
        ["chromium", "gpuExperiments.chromium"],
        ["logs", "gpuExperiments.logs"],
    ];
    const HINTS: Record<string, MessageKey> = {
        NVD_10BIT: "gpuExperiments.tenBitHint",
        "disable-gpu-sandbox": "gpuExperiments.sandboxHint",
        keepAfterCrash: "gpuExperiments.keepAfterCrashHint",
        ZAM_GPU_LOG: "gpuExperiments.logHint",
        extraEnv: "gpuExperiments.extraEnvHint",
        extraSwitches: "gpuExperiments.extraSwitchesHint",
    };
    const TITLES: Record<string, MessageKey> = {
        keepAfterCrash: "gpuExperiments.keepAfterCrash",
        ZAM_GPU_LOG: "gpuExperiments.log",
        extraEnv: "gpuExperiments.extraEnv",
        extraFeatures: "gpuExperiments.extraFeatures",
        extraDisabledFeatures: "gpuExperiments.extraDisabledFeatures",
        extraSwitches: "gpuExperiments.extraSwitches",
    };
    const ALL_LOGS: Record<string, string> = {
        ZAM_GPU_LOG: "on",
        NVD_LOG: "verbose",
        ZAM_VK_DEBUG: "on",
        "chromium-log": "media",
        LIBVA_MESSAGING_LEVEL: "2",
    };

    let info = $state<State | null>(null);
    let options = $state<Record<string, string>>({});
    let error = $state("");
    let saves = 0;
    let log = $state<string | null>(null);
    let copied = $state(false);

    const title = (id: string) => (TITLES[id] ? t(TITLES[id]) : id);
    const valueLabel = (v: string) =>
        v === "on"
            ? t("gpuExperiments.on")
            : v === "off"
              ? t("gpuDebug.nvidiaVideoOff")
              : v;
    const key = (o: Record<string, string>) =>
        JSON.stringify(Object.entries(o).sort());
    const changed = $derived(!!info && key(options) !== key(info.applied));

    async function load() {
        if (!debug) return;
        try {
            info = await debug.get();
            options = info.options;
        } catch (e) {
            error = (e as Error)?.message ?? String(e);
        }
    }
    onMount(load);

    async function save(next: Record<string, string>) {
        if (!debug || !info) return;
        const previous = options;
        const turn = ++saves;
        options = next;
        error = "";
        try {
            // What comes back leaves out anything main refused.
            const accepted = await debug.set($state.snapshot(next));
            info.paused = false;
            // A later change is already on its way.
            if (turn === saves) options = accepted;
        } catch (e) {
            if (turn === saves) options = previous;
            error = (e as Error)?.message ?? String(e);
        }
    }

    function set(id: string, value: string) {
        const next = { ...options };
        if (value) next[id] = value;
        else delete next[id];
        void save(next);
    }

    async function showLog() {
        log = (await debug?.readLog()) ?? "";
    }

    async function clearLog() {
        await debug?.clearLog();
        log = "";
    }

    // --- video test ---------------------------------------------------------
    let testing = $state(false);
    let results = $state<Record<string, ClipResult>>({});
    let tested = $state(false);
    let videos = $state<Record<string, HTMLVideoElement>>({});

    async function runTest() {
        testing = true;
        tested = true;
        results = {};
        await tick();
        for (const clip of TEST_CLIPS) {
            const video = videos[clip.file];
            if (!video) break;
            results[clip.file] = await playTestClip(clip, video);
        }
        testing = false;
    }

    /** Everything a tester should send back, in one text. */
    async function report(): Promise<string> {
        const gpu = await window.desktop?.gpu?.info().catch(() => null);
        return [
            `Options: ${JSON.stringify(info?.applied ?? {})}`,
            ...TEST_CLIPS.filter((c) => results[c.file]).map(
                (c) => `${c.name}: ${describeResult(c, results[c.file])}`,
            ),
            "",
            JSON.stringify(gpu, null, 2),
            "",
            (await debug?.readLog()) ?? "",
        ].join("\n");
    }

    async function copyReport() {
        try {
            await navigator.clipboard.writeText(await report());
            copied = true;
            setTimeout(() => (copied = false), 1500);
        } catch (e) {
            error = (e as Error)?.message ?? String(e);
        }
    }

    async function saveReport() {
        const url = URL.createObjectURL(
            new Blob([await report()], { type: "text/plain" }),
        );
        downloadObjectUrl(url, "zam-gpu-report.txt");
        revokeLater(url);
    }

    const smallButton =
        "px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-hover text-zam-textPrimary disabled:opacity-50";
</script>

{#if debug && info}
    <section>
        <p class="section-heading mb-2">{t("gpuExperiments.title")}</p>
        <p class="mb-2 text-xs text-zam-textMuted">
            {t("gpuExperiments.intro")}
        </p>
        {#if info.paused}
            <p class="mb-2 text-xs text-zam-warning">
                {t("gpuExperiments.paused")}
            </p>
        {/if}
        {#if error}
            <p class="mb-2 text-xs text-zam-danger break-all">{error}</p>
        {/if}

        <SettingRow
            title={t("gpuExperiments.test")}
            hint={t("gpuExperiments.testHint")}
        >
            <button onclick={runTest} disabled={testing} class={smallButton}
                >{testing
                    ? t("gpuExperiments.testing")
                    : t("gpuExperiments.run")}</button
            >
        </SettingRow>
        {#if tested}
            <div class="my-2 space-y-2">
                {#each TEST_CLIPS as clip (clip.file)}
                    {@const r = results[clip.file]}
                    <div class="flex items-center gap-3">
                        <!-- svelte-ignore a11y_media_has_caption -->
                        <video
                            bind:this={videos[clip.file]}
                            playsinline
                            class="h-16 w-28 flex-shrink-0 rounded bg-black"
                        ></video>
                        <div class="min-w-0 text-xs">
                            <p class="text-zam-textPrimary">{clip.name}</p>
                            {#if r}
                                <p
                                    class="break-words font-mono select-text {clipPassed(
                                        clip,
                                        r,
                                    )
                                        ? 'text-zam-textMuted'
                                        : 'text-zam-danger'}"
                                >
                                    {describeResult(clip, r)}
                                </p>
                            {/if}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}

        <SettingRow
            title={t("gpuExperiments.report")}
            hint={t("gpuExperiments.reportHint")}
        >
            <div class="flex flex-shrink-0 gap-2">
                <button onclick={copyReport} class={smallButton}
                    >{copied
                        ? t("debugSettings.copied")
                        : t("common.copy")}</button
                >
                <button onclick={saveReport} class={smallButton}
                    >{t("common.save")}</button
                >
            </div>
        </SettingRow>

        {#each GROUPS as [group, heading]}
            {@const defs = info.definitions.filter((d) => d.group === group)}
            {#if defs.length}
                <p class="mb-1 mt-4 text-xs font-semibold text-zam-textMuted">
                    {t(heading)}
                </p>
                {#if group === "logs"}
                    <div class="mb-2 flex flex-wrap gap-2">
                        <button
                            onclick={() => save({ ...options, ...ALL_LOGS })}
                            class={smallButton}
                            >{t("gpuExperiments.allLogs")}</button
                        >
                        <button onclick={showLog} class={smallButton}
                            >{t("gpuExperiments.showLog")}</button
                        >
                        <button onclick={clearLog} class={smallButton}
                            >{t("gpuExperiments.clearLog")}</button
                        >
                    </div>
                {/if}
                {#each defs as def (def.id)}
                    <SettingRow
                        title={title(def.id)}
                        hint={HINTS[def.id] ? t(HINTS[def.id]) : undefined}
                        controlId={def.values
                            ? undefined
                            : `gpu-debug-${def.id}`}
                        stacked={!def.values}
                    >
                        {#if def.values}
                            <Select
                                variant="row"
                                label={title(def.id)}
                                value={options[def.id] ?? ""}
                                onchange={(e) =>
                                    set(def.id, e.currentTarget.value)}
                            >
                                <option value="">{t("common.default")}</option>
                                {#each def.values as v}
                                    <option value={v}>{valueLabel(v)}</option>
                                {/each}
                            </Select>
                        {:else}
                            <input
                                id="gpu-debug-{def.id}"
                                value={options[def.id] ?? ""}
                                onchange={(e) =>
                                    set(def.id, e.currentTarget.value.trim())}
                                spellcheck="false"
                                autocomplete="off"
                                class="field min-w-0 font-mono text-xs md:w-64"
                            />
                        {/if}
                    </SettingRow>
                {/each}
            {/if}
        {/each}
        {#if log !== null}
            <pre
                class="mt-2 max-h-80 overflow-auto whitespace-pre text-xs font-mono text-zam-textPrimary select-text">{log ||
                    t("gpuExperiments.logEmpty")}</pre>
        {/if}

        <div class="mt-3 flex items-center gap-3">
            <p class="flex-1 text-xs text-zam-warning">
                {changed ? t("gpuDebug.restartToApply") : ""}
            </p>
            <button
                onclick={() => save({})}
                disabled={!Object.keys(options).length}
                class={smallButton}>{t("gpuExperiments.reset")}</button
            >
            {#if changed}
                <button
                    onclick={() => window.desktop?.gpu?.relaunch()}
                    class="button button-primary"
                    >{t("gpuDebug.restart")}</button
                >
            {/if}
        </div>
    </section>
{/if}
