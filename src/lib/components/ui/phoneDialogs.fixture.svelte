<script lang="ts">
    import FormDialog from "./FormDialog.svelte";
    import Select from "./Select.svelte";

    interface Props {
        onEnter?: () => void;
        onChoose?: (value: string) => void;
    }

    let { onEnter = () => {}, onChoose = () => {} }: Props = $props();

    let order = $state("recent");
</script>

<FormDialog title="Create room" onClose={() => {}} {onEnter}>
    <input id="name" enterkeyhint="next" />
    <input id="topic" enterkeyhint="done" />
    <Select
        label="Order"
        bind:value={order}
        onchange={(event) => onChoose(event.currentTarget.value)}
    >
        <option value="recent">Latest message</option>
        <option value="name">Name</option>
    </Select>
</FormDialog>
