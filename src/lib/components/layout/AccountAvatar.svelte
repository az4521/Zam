<script lang="ts">
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { createAccountMediaRetry } from "$lib/stores/mediaAuth.svelte";
    import type { StoredAccount } from "$lib/utils/accounts";

    interface Props {
        account: StoredAccount;
        size?: number;
    }
    let { account, size = 32 }: Props = $props();

    // The active account's media goes through the shared healer. Any other
    // account's cached avatar lives on ITS homeserver and needs ITS token (with
    // fallback to the active account's homeserver if its OAuth token expired),
    // retried on transient failures and backed by tinyKey while loading.
    const isActive = $derived(account.userId === auth.userId);
    const inactiveRetry = createAccountMediaRetry(
        () => (isActive ? null : (account.avatarUrl ?? null)),
        () => account,
    );
</script>

<Avatar
    src={isActive ? (account.avatarUrl ?? null) : inactiveRetry.src}
    tinyKey={account.avatarUrl ?? null}
    name={account.displayName ?? account.userId}
    id={account.userId}
    {size}
/>
