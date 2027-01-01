/** A room's name as shown in running text: channels get a `#`, direct messages and
 *  group chats don't. */
export function roomLabel(name: string, isDirect: boolean): string {
    return isDirect ? name : `#${name}`;
}
