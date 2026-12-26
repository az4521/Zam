/** What a picker reports to the search field above it, when the phone's picker
 *  panel owns that field. The picker keeps the results and the cursor in them. */
export interface PickerSearchBinding {
    placeholder: string;
    label: string;
    hasOptions: boolean;
    listboxId: string;
    activeOptionId: string | undefined;
    onkeydown: (event: KeyboardEvent) => void;
}
