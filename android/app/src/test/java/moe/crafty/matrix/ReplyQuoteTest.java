package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.json.JSONObject;
import org.junit.Test;

public class ReplyQuoteTest {

    private static JSONObject json(String s) throws Exception {
        return new JSONObject(s.replace('\'', '"'));
    }

    @Test
    public void findsRepliesButNotThreadFallbacks() throws Exception {
        assertEquals("$a", ReplyQuote.targetOf(json(
            "{'m.relates_to':{'m.in_reply_to':{'event_id':'$a'}}}")));
        assertNull(ReplyQuote.targetOf(json("{'m.relates_to':{'rel_type':'m.thread',"
            + "'is_falling_back':true,'m.in_reply_to':{'event_id':'$a'}}}")));
        assertNull(ReplyQuote.targetOf(json("{'body':'x'}")));
        assertNull(ReplyQuote.targetOf(null));
    }

    @Test
    public void quotesOneShortLine() throws Exception {
        assertEquals("new text", ReplyQuote.textOf("m.room.message",
            json("{'msgtype':'m.text','body':'> <@a:b> old\\n\\nnew\\n  text'}")));
        assertEquals("Image", ReplyQuote.textOf("m.room.message",
            json("{'msgtype':'m.image','body':'a.png'}")));
        assertEquals("look", ReplyQuote.textOf("m.room.message",
            json("{'msgtype':'m.image','body':'look','filename':'a.png'}")));
        assertEquals("", ReplyQuote.textOf("m.room.encrypted", json("{}")));
        StringBuilder emoji = new StringBuilder();
        for (int i = 0; i < 100; i++) emoji.append("\ud83d\ude00");
        String cut = ReplyQuote.textOf("m.room.message",
            new JSONObject().put("body", emoji.toString()));
        assertEquals(81, cut.codePointCount(0, cut.length()));
        assertEquals("\u21a9 Bob", ReplyQuote.line("Bob", ""));
    }
}
