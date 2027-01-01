#!/bin/sh
# Writes /usr/share/nginx/html/config.json from ZAM_* environment variables,
# unless a config.json was mounted (or ZAM_CONFIG_JSON holds the whole file).
# Unset variables are left out, so the app keeps its built-in default.
set -eu

target=/usr/share/nginx/html/config.json

if [ -n "${ZAM_CONFIG_JSON:-}" ]; then
    printf '%s\n' "$ZAM_CONFIG_JSON" > "$target"
    echo "zam: wrote config.json from ZAM_CONFIG_JSON"
    exit 0
fi

# A mounted file wins over the environment. (`test -w` cannot see a
# read-only mount, so look the path up in the mount table.)
if grep -q " $target " /proc/mounts 2>/dev/null; then
    echo "zam: using the mounted config.json"
    exit 0
fi

# JSON string escaping for the characters a URL or key could carry.
json_string() {
    printf '"%s"' "$(printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')"
}

json_bool() {
    case "$(printf '%s' "$1" | tr 'A-Z' 'a-z')" in
        1 | true | yes | on) printf 'true' ;;
        *) printf 'false' ;;
    esac
}

entries=""
add() {
    if [ -n "$entries" ]; then entries="$entries,
"; fi
    entries="$entries    \"$1\": $2"
}

[ -n "${ZAM_DEFAULT_HOMESERVER:-}" ] && add default_homeserver "$(json_string "$ZAM_DEFAULT_HOMESERVER")"
[ -n "${ZAM_DISABLE_CUSTOM_HOMESERVER:-}" ] && add disable_custom_homeserver "$(json_bool "$ZAM_DISABLE_CUSTOM_HOMESERVER")"
[ -n "${ZAM_DISABLE_REGISTRATION:-}" ] && add disable_registration "$(json_bool "$ZAM_DISABLE_REGISTRATION")"
[ -n "${ZAM_DISABLE_FEDERATION:-}" ] && add disable_federation "$(json_bool "$ZAM_DISABLE_FEDERATION")"
[ -n "${ZAM_PUSH_GATEWAY_URL:-}" ] && add push_gateway_url "$(json_string "$ZAM_PUSH_GATEWAY_URL")"
# Set but empty turns web push off.
[ -n "${ZAM_WEBPUSH_VAPID_PUBLIC_KEY+x}" ] && add webpush_vapid_public_key "$(json_string "$ZAM_WEBPUSH_VAPID_PUBLIC_KEY")"
[ -n "${ZAM_WEBPUSH_APP_ID:-}" ] && add webpush_app_id "$(json_string "$ZAM_WEBPUSH_APP_ID")"
[ -n "${ZAM_UPDATE_CHECK:-}" ] && add update_check "$(json_bool "$ZAM_UPDATE_CHECK")"
[ -n "${ZAM_KLIPY_API_KEY:-}" ] && add klipy_api_key "$(json_string "$ZAM_KLIPY_API_KEY")"
# Set but empty turns Tenor off.
[ -n "${ZAM_TENOR_API_KEY+x}" ] && add tenor_api_key "$(json_string "$ZAM_TENOR_API_KEY")"
[ -n "${ZAM_TELEGRAM_PROXY_URL:-}" ] && add telegram_proxy_url "$(json_string "$ZAM_TELEGRAM_PROXY_URL")"
[ -n "${ZAM_DISCORD_REFRESH_URL:-}" ] && add discord_refresh_url "$(json_string "$ZAM_DISCORD_REFRESH_URL")"
[ -n "${ZAM_SERVICE_KEY:-}" ] && add service_key "$(json_string "$ZAM_SERVICE_KEY")"
# Already JSON: an object of appearance defaults.
[ -n "${ZAM_APPEARANCE:-}" ] && add appearance "$ZAM_APPEARANCE"
# Already JSON: an object of other default settings.
[ -n "${ZAM_DEFAULT_SETTINGS:-}" ] && add default_settings "$ZAM_DEFAULT_SETTINGS"
# Already JSON: an array of links.
[ -n "${ZAM_HOME_LINKS:-}" ] && add home_links "$ZAM_HOME_LINKS"

if [ -n "$entries" ]; then
    printf '{\n%s\n}\n' "$entries" > "$target"
else
    printf '{}\n' > "$target"
fi
echo "zam: wrote config.json from the environment"
