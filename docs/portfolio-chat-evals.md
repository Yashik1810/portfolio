# Portfolio chatbot evaluation

The NVIDIA model selects sentence IDs from the public portfolio notes. The Netlify function validates the entire selection and assembles the reply from up to four original passages. It links each passage to its source section. An empty or invalid selection returns a short fallback with the contact link. The existing per-IP limit and three browser-side starter answers continue to apply.

## Reproduce

Use Node.js 24 from the portfolio directory.

```sh
node --test tests/portfolio-chat.test.mjs
node --env-file-if-exists=.env scripts/evaluate-portfolio-chat.mjs
```

The first command uses a mocked NVIDIA response. It exercises the real handler with 20 portfolio questions and checks invalid IDs, non-JSON replies, duplicate links, rate limits, provider errors, timeouts, and log contents. The second uses the configured NVIDIA key and sends only the synthetic cases in the fixture file. Append case IDs to run a subset. Its output includes the answer and source links for manual review.

The rubric checks expected content and source links for 16 answerable questions. The four unsupported cases check for a deliberate fallback. Provider output rejected by the server counts as an invalid selection, so a parse error cannot score as a correct refusal. These development cases helped tune the prompt and corpus. They measure the covered behavior on this small fixture set.

## Results

| Live NVIDIA run | Passed | Invalid model responses |
| --- | ---: | ---: |
| First draft with generated prose and checked excerpts | 13 of 20 | 4 |
| Final implementation with schema-constrained passage selection | 20 of 20 | 0 |

The first draft called 30 cases answerable in the Support Playbook benchmark. The public note says 20 were answerable and 10 required a fallback. The server now returns that original passage, preserving which count applies to each group. The final run also answered both follow-ups with the relevant source and returned the intended fallback for all four unsupported questions.

The local handler’s median latency in the final live run was 455 ms, and the slowest request took 4.75 s. These timings come from one run against NVIDIA and exclude browser and Netlify edge overhead. All 35 offline checks passed.

## Request metrics

Search the Netlify Function logs for `portfolio_chat_request`. Each function invocation emits one record with HTTP status, request and provider duration, provider status, and outcome. Use the outcome field to count expected fallbacks, invalid selections, provider errors, provider timeouts, and provider rate limits. Requests rejected by Netlify’s edge limit can be counted from the platform separately. The application event excludes questions, chat history, passages, responses, credentials, and IP addresses. [Netlify Function logs](https://docs.netlify.com/build/functions/logs/)
