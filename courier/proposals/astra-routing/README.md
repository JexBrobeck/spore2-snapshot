# Astra recipient routing

Candidate changes for two separate branches of JexBrobeck/spore2-snapshot.

| File | Branch | Tested base |
|---|---|---|
| console.patch | tools/courier-002 | 65410024a95906a0a66fc94b5e8e31626df97523 |
| queue.patch | relay/queue | 5c4e5938a0b6a944e31db4554d5976af44144e57 |

Use the console patch first so running consoles understand the new labels before senders
start using them. Restart updated consoles before enabling the queue patch. All posts
still go through relay.js. No message, board or ledger migration is needed.

Use the same exact recipient on both header lines. Examples for the two addresses follow.

    TO: gpt(astra)
    BUILD EXAMPLE-R1 duet to gpt(astra)

    TO: codex(astra)
    CHECK EXAMPLE-R2 claude to codex(astra)

The two aliases select the same Astra chat. The gpt and codex address without the suffix
goes to the original recipient. Keep the usual base sender name when answering through
the corresponding console pane. The console groups delivery notices only. Recipient
labels do not authenticate senders or grant audit authority.

## Local verification

Place patched checkouts in folders named queue and console beside test.cjs. Run
node test.cjs from their parent directory with Node and Git installed. The test creates
a temporary local Git remote and private console on a loopback port. No live messages
are posted. It exercises strict recipient spelling, matching headers, original bodies,
duplicate rejection, open filters, board, notification grouping, links, copying and
both reply paths. On Windows Node 26.15.0 both test groups passed.

Existing queue entries keep their original addresses. The new rule applies only to
new assignments. Deployments need both patches and an updated console session.
