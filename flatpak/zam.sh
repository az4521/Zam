#!/bin/sh
# Flatpak launcher: run Electron through zypak so Chromium's sandbox works
# inside the Flatpak sandbox. CHROME_DESKTOP makes the Wayland app_id match
# the desktop file, so the compositor shows the right icon and name.
#
# Restarting from inside Zam starts this script with the environment the last run
# left. What that run set is not the user's choice, so drop it first: a setting
# changed since then would lose to its old value.
for name in $ZAM_LAUNCHER_SET; do
    unset "$name"
done
ZAM_LAUNCHER_SET=
# Export a variable unless the user set it (flatpak run --env=...).
put() {
    eval "[ -n \"\$$1\" ]" && return
    export "$1=$2"
    ZAM_LAUNCHER_SET="$ZAM_LAUNCHER_SET $1"
}
export TMPDIR="${XDG_RUNTIME_DIR}/app/${FLATPAK_ID}"
export CHROME_DESKTOP=moe.crafty.matrix.desktop
# Electron's userData directory is named after package.json "name" ("zam"), not
# the product name; try both.
for d in zam Zam; do
    user_data="${XDG_CONFIG_HOME:-$HOME/.config}/$d"
    gpu_prefs=$(cat "$user_data/gpu-prefs.json" 2>/dev/null)
    [ -n "$gpu_prefs" ] && break
done
# Settings > Debug > GPU experiments (electron/gpuDebug.cjs) writes the variables
# it wants to gpu-debug.env, NAME=value a line, before the choices below so they
# go by it. Zam removes gpu-debug.pending once it has been up for a bit: when
# it is still there, the last start with these settings failed, so leave them
# out. `zam --reset-gpu-debug` switches them off by hand.
if [ "$1" = --reset-gpu-debug ]; then
    shift
    rm -f "$user_data/gpu-debug.env" "$user_data/gpu-debug.pending"
    put ZAM_GPU_DEBUG_FAILED 1
elif [ -f "$user_data/gpu-debug.env" ]; then
    if [ -e "$user_data/gpu-debug.pending" ]; then
        put ZAM_GPU_DEBUG_FAILED 1
    else
        : >"$user_data/gpu-debug.pending"
        while IFS= read -r line; do
            name=${line%%=*}
            case "$name" in
            "$line" | *[!A-Za-z0-9_]*) ;;
            NVD_* | ZAM_* | LIBVA_* | VK_LOADER_DEBUG | GBM_BACKEND | __GL*)
                put "$name" "${line#*=}"
                ;;
            esac
        done <"$user_data/gpu-debug.env"
    fi
fi
# Everything Zam, Chromium, the VA-API driver and the Vulkan layer print, for the
# log in Settings: nobody sees the output of an app started from the menu.
if [ "$ZAM_GPU_LOG" = 1 ]; then
    exec >>"$user_data/gpu-debug.log" 2>&1
    echo "=== $(date) Zam starts ==="
    cat /sys/module/nvidia/version 2>/dev/null
fi
# NVIDIA hardware video decode goes through nvidia-vaapi-driver, which libva
# won't choose on its own. Only force it when every render node is NVIDIA, so
# hybrid laptops keep the integrated GPU's driver for the node Chromium
# actually opens.
if [ -z "$LIBVA_DRIVER_NAME" ]; then
    nv= other=
    for d in /sys/class/drm/renderD*/device/driver; do
        [ -e "$d" ] || continue
        case "$(basename "$(readlink "$d")")" in
            nvidia) nv=1 ;;
            *) other=1 ;;
        esac
    done
    if [ -n "$nv" ] && [ -z "$other" ]; then
        put LIBVA_DRIVER_NAME nvidia
    fi
fi
# Our nvidia-vaapi-driver build (/app/lib/dri, with NVD_LINEAR) ahead of the
# runtime's, however libva ends up choosing nvidia: the directory holds only
# nvidia_drv_video.so, so every other driver still comes from libva's own
# search path in the runtime, which follows.
if [ -z "$LIBVA_DRIVERS_PATH" ]; then
    lib="/usr/lib/$(uname -m)-linux-gnu"
    put LIBVA_DRIVERS_PATH "/app/lib/dri:$lib/dri:$lib/dri/intel-vaapi-driver:$lib/dri/nvidia-vaapi-driver:$lib/GL/lib/dri"
fi
# NVIDIA: Chromium's GL path can't show NVIDIA's hardware-decoded frames. Under
# X11 it hands them to the X server without their tiling and they render
# black; under Wayland it needs VA-API post-processing, which
# nvidia-vaapi-driver doesn't have, so it decodes in software. Its Vulkan path
# imports the frames itself. NVIDIA's Vulkan driver only imports NV12 frames
# that are pitch-linear (NVD_LINEAR, our driver patch) and that don't ask for
# COLOR_ATTACHMENT (the layer's fixup). main.cjs adds the Chromium flags when
# it sees ZAM_NVIDIA_VULKAN_VIDEO=1.
#
# Settings > Debug writes "nvidiaVideo" ("vulkan", "off", or unset for
# automatic) to gpu-prefs.json; ZAM_NVIDIA_VULKAN_VIDEO=0/1 overrides both.
# Automatic means NVIDIA drives the screens: the driver of each card with a
# connected output, so a desktop with the iGPU enabled still counts and an
# Optimus laptop (screens on the iGPU) doesn't. nvidia-drm without modesetting
# lists no outputs, so with none listed anywhere an NVIDIA card is enough. When
# all of that misses, main.cjs asks Chromium which GPU it renders on and
# records "nvidiaDetected" for the next launch.
display_drivers() {
    for s in /sys/class/drm/card*-*/status; do
        [ "$(cat "$s" 2>/dev/null)" = connected ] || continue
        card=${s#/sys/class/drm/}
        card=${card%%-*}
        basename "$(readlink "/sys/class/drm/$card/device/driver")"
    done | sort -u
}
has_nvidia_card() {
    for d in /sys/class/drm/card*/device/driver; do
        [ "$(basename "$(readlink "$d")")" = nvidia ] && return 0
    done
    [ -e /sys/module/nvidia_drm ]
}
if [ -z "$ZAM_NVIDIA_VULKAN_VIDEO" ]; then
    ZAM_LAUNCHER_SET="$ZAM_LAUNCHER_SET ZAM_NVIDIA_VULKAN_VIDEO"
    case "$gpu_prefs" in
    *'"nvidiaVideo":"vulkan"'*) ZAM_NVIDIA_VULKAN_VIDEO=1 ;;
    *'"nvidiaVideo":"off"'*) ZAM_NVIDIA_VULKAN_VIDEO=0 ;;
    *'"nvidiaVulkanFailed":'[0-9]*) ZAM_NVIDIA_VULKAN_VIDEO=0 ;;
    *)
        drivers=$(display_drivers)
        if [ "$drivers" = nvidia ] ||
            { [ -z "$drivers" ] && has_nvidia_card; }; then
            ZAM_NVIDIA_VULKAN_VIDEO=1
        else
            case "$gpu_prefs" in
            *'"nvidiaDetected":true'*) ZAM_NVIDIA_VULKAN_VIDEO=1 ;;
            esac
        fi
        ;;
    esac
fi
if [ "$ZAM_NVIDIA_VULKAN_VIDEO" = 1 ]; then
    export ZAM_NVIDIA_VULKAN_VIDEO
    put NVD_LINEAR 1
    put ZAM_VK_LAYER 1
    put ZAM_VK_FIXUP 1
fi
# NVIDIA hardware video encoding: nvidia-vaapi-driver only decodes, so
# /app/lib/dri-nvenc holds a driver of the same name (va-nvenc/zam_va_nvenc.c)
# that encodes H.264 with NVENC and passes everything else to the one in
# /app/lib/dri. Experimental, so only when Settings > Debug turns it on
# ("nvidiaEncode":true) or ZAM_NVENC=1; main.cjs adds the Chromium flags.
if [ -z "$ZAM_NVENC" ]; then
    ZAM_LAUNCHER_SET="$ZAM_LAUNCHER_SET ZAM_NVENC"
    case "$gpu_prefs" in
    *'"nvidiaEncode":true'*) ZAM_NVENC=1 ;;
    esac
fi
if [ "$ZAM_NVENC" = 1 ] && has_nvidia_card; then
    export ZAM_NVENC
    # Already there after a restart when the path is the user's own.
    case "$LIBVA_DRIVERS_PATH" in
    /app/lib/dri-nvenc:*) ;;
    *) export LIBVA_DRIVERS_PATH="/app/lib/dri-nvenc:$LIBVA_DRIVERS_PATH" ;;
    esac
fi
# ZAM_VK_DEBUG=1 logs the layer's view of every frame import.
if [ "${ZAM_VK_DEBUG:-0}" != 0 ]; then
    put ZAM_VK_LAYER 1
fi
export ZAM_LAUNCHER_SET
if [ "$ZAM_GPU_LOG" = 1 ]; then
    env | grep -E '^(NVD_|ZAM_|LIBVA_|VK_|GBM_|__GL)' | sort
fi
exec zypak-wrapper /app/zam/zam "$@"
