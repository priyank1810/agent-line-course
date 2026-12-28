/* In-depth chapters. A light text format, read by deepHtml() in app.js:
   ## section, ### heading, - or 1. lists, | tables |, ~code~, **bold**, ~~~title code blocks,
   @clip video-id part | title     puts part N of the detailed video series there
   @lab name arg | title | intro     @q question | right | wrong | wrong | wrong | why     @src title | address */
const DEEP = {};
DEEP.llm = String.raw`
How the text is cut, how the next token is chosen, how the model was made, and what follows from that when you build.

## From text to numbers: tokens and embeddings
@clip llm-tokens 1 | Tokens
@clip llm-meaning 2 | Meaning as numbers
A model does not see letters. A **tokenizer** cuts text into pieces from a fixed list, often 50,000 to 250,000 entries long. Common words are one token. Rare words, names and many non-English languages need more.

- **Cost and limits are counted in tokens**, not words. English text is often around 1.3 tokens a word, but this differs for every model. Count with the tool of your provider.
- **Letter puzzles are hard** ("how many r in strawberry"), because the model sees pieces, not letters.
- **Numbers and code** can be cut in strange places. This is one reason to give arithmetic to a tool.

Each token becomes a list of numbers, an **embedding**. The model also needs to know the order, so position information is mixed in.

## Inside the network: attention and layers
@clip llm-attention 3 | Attention
Most language models are **transformers**. The text passes through many layers, one after another. Each layer has two main parts:

1. **Attention.** For every token, the model works out which earlier tokens matter, and collects information from them. In "The cup fell because it was full", attention helps connect "it" to "cup".
2. **Feed-forward network.** Works on each token separately. Much of what the model has learned is stored here.

After the last layer, the model gives a score, called a **logit**, to every token in its list. A function named softmax turns the scores into probabilities.

| Word | Meaning |
| Parameters, or weights | The learned numbers. "70B" means 70 billion of them. |
| Context window | The most tokens it can handle in one request, input and output together on most models. |
| Mixture of experts (MoE) | Only some parts of the network work on each token, so a very large model can run at lower cost. |
| Multimodal | Images or sound are turned into tokens too, and go through the same network. |

## Choosing the next token
@clip llm-next 4 | The next word
The model gives probabilities. A **sampling** rule makes the choice.

- **Greedy:** always take the most likely one. Steady, but it can get stuck in repetition.
- **Temperature:** below 1 makes strong candidates stronger. Above 1 makes the choice wilder.
- **Top-k:** keep only the k best candidates.
- **Top-p (nucleus):** keep the smallest group whose probabilities add up to p.
- **Min-p:** drop everything that is far less likely than the best one.

@lab sampling | Change the sampling rules | Move one slider at a time, and see which words are left.

**Temperature 0 is not a promise of identical answers.** Small differences in how the servers calculate can still change a token, and then everything after it. Some newer models do not accept these settings at all, and you steer them with instructions and an effort level.

## How a model is made
@clip llm-train 5 | How a model is made
1. **Pre-training.** Predict the next token over a very large amount of text. This is the longest and most expensive step. The result continues text well, but does not follow instructions reliably.
2. **Instruction tuning.** Train on examples of good answers to requests.
3. **Preference tuning.** People or models compare answers, and training moves towards the better ones. You may meet the names RLHF and DPO.
4. **Reinforcement learning on checkable tasks.** Reward right answers in maths, code and tool use. This is behind much of the progress in reasoning and agents.

### Should you train your own?
@clip llm-tune 6 | Should you train?
| You want | Best first step |
| New or changing facts | Retrieval, not training |
| A certain tone or format | Better instructions and a few examples |
| The same narrow task, millions of times, for less | Fine-tune a small model, once you have an evaluation |
| New behaviour that prompting cannot reach | Fine-tuning, with good data |

**LoRA** is a popular way to fine-tune. It trains a small set of extra weights and leaves the original ones alone, so it needs far less memory. **Distillation** trains a small model on the answers of a large one. Check the licence and terms first.

## Why it makes things up
@clip llm-wrong 7 | Invented facts
- Training rewards likely text. True and likely are often the same, but not always.
- It has no clear line between "I read this many times" and "this sounds right".
- Rare facts, exact numbers, quotes, links and recent events are the weakest areas.
- A leading question ("Why did X happen?") pushes it to accept something false.

**What helps, from strongest to weakest:** check with a tool or database, give the source text and ask for quotes, allow "I don't know", ask for a second independent check. Asking it "to be accurate" does very little.

## Long inputs are not read evenly
@clip llm-long 8 | A full desk
Research from 2023 ("Lost in the Middle") found that models used information best at the beginning or end of a long input, and worse in the middle. Newer models do much better, but test your own case. Put long documents first and the question last, remove what is not needed, and ask for quotes before the answer.

@q Why does a model struggle to count the letters in a word? | It sees tokens, not single letters | It was never shown that word | Its temperature is too low | Its context window is too small | A word may be one or two tokens, so the letters are not directly visible.
@q What does top-p = 0.9 do? | Keeps the smallest group of tokens that adds up to 90% | Keeps 90% of all tokens | Makes the answer 90% correct | Stops after 90 tokens | The size of the group changes with how sure the model is.
@q Your product facts change each week. What should you do first? | Give the facts at question time, with retrieval | Fine-tune every week | Raise the temperature | Pre-train a new model | Training is a poor way to store facts that change.
@q Which is the strongest protection against invented facts? | Checking against a tool or a source | Asking it to be accurate | Using capital letters | A longer greeting | Only a real check can tell likely from true.
@src Attention Is All You Need (transformers) | https://arxiv.org/abs/1706.03762
@src Lost in the Middle | https://arxiv.org/abs/2307.03172
@src LoRA | https://arxiv.org/abs/2106.09685
`;
DEEP.inference = String.raw`
What a model server does with your request, where the time and memory go, and every common method for making it faster or cheaper.

## The two phases, in detail
@clip infer-speed 1 | Where the time goes
**Prefill** handles all prompt tokens together. The computer can do this work in parallel, so it is usually limited by calculation speed. **Decode** makes one token at a time. For each one, the weights must be read from memory again, so it is usually limited by memory speed.

| Measure | What it tells you | Mostly depends on |
| Time to first token (TTFT) | How long until something appears | Waiting line, prompt length, cache |
| Time per output token (TPOT) | How fast the text flows | Memory speed, batch size |
| End-to-end time | TTFT + tokens × TPOT | Answer length, thinking tokens |
| Throughput | Tokens per second for all users together | Batching |
| Goodput | Requests per second that meet your time target | The balance of everything |

Look at the slow end, not only the average. **p95** means that 95% of requests are faster than this. An agent that makes 20 calls has a 64% chance of meeting at least one slower one (1 − 0.95²⁰).

## The KV cache: the memory of a conversation
@clip infer-kv 2 | The KV cache
In attention, each new token looks back at all earlier ones. To avoid working them out again, the server keeps two lists of numbers for each token, called keys and values. This is the **KV cache**. It saves a great deal of time, and uses a great deal of memory.

~~~The size of a KV cache
bytes = 2 × layers × kv_heads × head_size × bytes_per_number × tokens × conversations
~~~

@lab kv | Fill the memory of a server | See how long conversations can need more memory than the model itself.

Ways to make it smaller:

- **Grouped-query attention (GQA):** several attention heads share the same keys and values. Many open models use it.
- **Paged memory:** store the cache in small blocks, as an operating system does. vLLM made this popular as PagedAttention. It wastes much less space.
- **Fewer bits** for the cached numbers.
- **Move old blocks** to normal memory or disk, and bring them back when needed.

## Batching: many users on one machine
@clip infer-batch 3 | Batching
Reading the weights once can serve many conversations. That is why providers group requests.

- **Static batching:** start a group together, and wait for the longest one.
- **Continuous batching:** after every step, finished requests leave and new ones enter.
- **Chunked prefill:** cut a very long prompt into parts, so that it does not make everyone else wait.

@lab batch | Static or continuous | Twelve requests of different lengths. Each number is one request.

A larger batch gives more tokens per second in total, but each user may get theirs more slowly. This is the central trade in serving.

## Prompt caching and prefix reuse
@clip infer-prefix 4 | Prompt caching
If two requests start with exactly the same tokens, the server can keep the KV cache of that part. Providers sell this as **prompt caching**. The rules are similar everywhere:

- The match must be exact, from the first token. One changed character near the top loses everything after it.
- Order your prompt from most stable to least stable: tools, instructions, documents, conversation, new question.
- Do not put a date, a random id or a changing list near the top.
- Entries expire, often after minutes. Reading is much cheaper than normal input. Writing may cost a little more.

Watch the cache numbers in the usage part of each reply. If reads stay at zero, something near the top is changing.

## Speculative decoding
@clip infer-guess 5 | Guess and check
A small, fast model guesses the next few tokens. The large model checks all of them in one step, keeps the right ones, and corrects the first wrong one. With the exact form of the method, the large model's output distribution does not change. Only the speed does.

@lab spec | How much does guessing help? | Change how often guesses are right, and how expensive a guess is.

It works best on predictable text such as code or repeated phrases. Related ideas let the large model guess for itself with extra parts (Medusa, EAGLE), or copy guesses from the prompt.

## Quantisation: fewer bits for each number
@clip infer-bits 6 | Fewer bits
| Format | Size against 16 bits | Typical effect |
| FP16, BF16 | 100% | The usual starting point |
| FP8, INT8 | 50% | Usually very close to the original |
| INT4 (GPTQ, AWQ and others) | About 25% | Often good. Test hard tasks, other languages and long inputs |
| 3 bits and below | Less | Losses are often easy to see |

Quantise the weights, the cache, or both. A score on a public test can stay the same while your own task gets worse, so run your own evaluation.

## More than one GPU
@clip infer-gpus 7 | More than one GPU
- **Tensor parallel:** cut each layer into parts, and work on them at the same time. Needs very fast links.
- **Pipeline parallel:** the first GPU holds the first layers, the next GPU the following ones.
- **Replicas:** full copies. The simplest way to serve more users.
- **Separate prefill and decode:** one group of machines reads, another writes, and the KV cache travels between them. Useful at large scale.
- **Smart routing:** send a conversation back to the machine that still holds its cache.

## Structured output, from the inside
@clip infer-shape 8 | The right shape
To guarantee valid JSON, the server compares every possible next token with your schema, and sets the forbidden ones to zero before sampling. This is **constrained decoding**. The shape is then right, but the values can still be wrong. A very tight format can also hurt quality, so leave room for a short reason before the final field.

## Where to run it
@clip infer-where 9 | Where to run it
| Option | Good for | Be careful |
| Provider API | Best models, no servers, quick start | Price per token, rate limits, data rules |
| Cloud platform | Company contracts, regions, one bill | New features can arrive later |
| Your own GPUs with vLLM, SGLang or TensorRT-LLM | Steady high volume, private data, own models | You need people who can run it. Idle GPUs still cost money |
| Your own computer with llama.cpp, Ollama or MLX | Privacy, offline use, learning | Smaller models, slower |

**When does your own server pay off?** Divide its cost per hour by the tokens it really makes per hour, at the load you really have. A machine that is busy 10% of the time costs ten times more per token than the brochure says.

## A checklist for a slow agent
@clip infer-slow 10 | A slow agent
1. Measure each call: waiting, first token, tokens written, tool time. Tools are often the slowest part.
2. Cut the output first: shorter answers, less thinking on easy steps.
3. Get the cache working.
4. Run independent tool calls and sub-tasks at the same time.
5. Use a smaller model for simple steps, with a check.
6. Stream, and show progress.
7. Send work that can wait through a **batch API**. It is usually cheaper.

@q Decode is usually limited by what? | How fast weights can be read from memory | The number of files on disk | The length of the system prompt only | The internet connection | Every new token needs another pass over the weights.
@q What does continuous batching change? | Finished requests leave and new ones join at every step | All requests must have the same length | Each user gets a separate GPU | The model is trained while it serves | No place stays empty while the longest request finishes.
@q Your cache reads are always zero. What is the likely reason? | Something near the start of the prompt changes each time | The answers are too short | The model is too large | You use streaming | A prefix must match exactly, from the first token.
@q What happens to quality with exact speculative decoding? | It stays the same, because the large model checks each token | It falls to the level of the small model | It always gets better | It depends on the user | The small model only suggests. The large model decides.
@src Inside vLLM: anatomy of an inference system | https://vllm.ai/blog/2025-09-05-anatomy-of-vllm
@src PagedAttention and vLLM (paper) | https://arxiv.org/abs/2309.06180
@src Speculative decoding (paper) | https://arxiv.org/abs/2211.17192
`;
DEEP.reasoning = String.raw`
How reasoning is trained, how to control and pay for it, and how to tell real progress from good-looking text.

## Four ways to get better thinking
@clip reason-ways 1 | Four ways to think better
| Method | How it works | Cost |
| Chain of thought in the prompt | Ask an ordinary model to work step by step | A longer answer |
| A reasoning model | Trained to write long thinking before it answers | Thinking tokens |
| Several tries and a vote (self-consistency) | Run the same question many times and take the most common answer | Every try |
| Try and check | Write several answers, and let a test or a judge choose | Tries and checks |

All of them spend more work at the moment of answering. This is called **test-time compute**. It is a second way to get better results, next to training a larger model.

## How reasoning models are trained
@clip reason-train 2 | How a model learns to think
The main idea is reinforcement learning on tasks where a computer can check the answer, such as maths, code and logic. The model tries many times. Attempts that end in a right answer make their steps more likely in future. Over time it learns habits that nobody wrote down: split the problem, check a result, go back.

What follows from this:

- It is strongest where answers can be checked, and gains less in taste, tone or simple facts.
- If the check has a hole, the model may learn to use the hole. This is **reward hacking**. In real work it looks like code that passes the test without solving the problem.

## Controls you will meet
@clip reason-control 3 | The empty answer
- **Effort or level:** low, medium, high. How much work to do in general. On some models this also changes how many tool calls it makes.
- **A thinking budget in tokens:** an older style. Some newer models no longer accept it.
- **Adaptive thinking:** the model decides for each request how much it needs.
- **Visible thinking:** you may get a summary, short progress notes, or nothing. You usually pay for all of it.
- **Interleaved thinking:** thinking between tool calls, not only at the start. Very useful for agents, because each result can change the plan.

**A common mistake:** a low limit on output tokens. Thinking counts as output, so the model can use up the limit and return an empty or cut answer. Always look at the stop reason.

**Another one:** in a loop with tools, many APIs want the thinking parts sent back unchanged. Do not edit or drop them unless the documentation says so.

## Prompting a reasoning model
@clip reason-ask 4 | Talk to a thinking model
- Give the goal, the limits and what a good result looks like. Do not prescribe every step. Its own plan is often better than yours.
- "Think step by step" is mostly unnecessary.
- Say how the result will be checked, and give it the tool to check.
- For hard tasks, put the whole description in the first message.
- If it thinks too long on easy tasks, lower the effort before you rewrite the prompt.

## Finding the right level: a small experiment
@clip reason-level 5 | How much thinking?
1. Take 30 or more real tasks, with a way to score them.
2. Run each task several times at low, medium and high.
3. Write down pass rate, cost and time.
4. Calculate the cost for each **passed** task.
5. Choose the lowest level that meets your target. Do this separately for each kind of request.

~~~Cost of one passed task
cost_per_pass = (input_tokens × input_price + output_tokens × output_price) / pass_rate
# output_tokens includes the thinking
~~~

## Limits, and how far to trust it
@clip reason-trust 6 | Can you believe it?
- **Overthinking:** on easy questions, long thinking adds cost, and can turn a right first idea into a wrong answer.
- **Missing facts:** it cannot reason its way to data it does not have.
- **Errors add up:** a wrong early step can guide everything after it.
- **The explanation may not be the real cause.** Studies have shown models using a hint without mentioning it. Do not use the thinking text as proof for an audit.

**Trust results that something else has checked:** a test that ran, a sum done by a tool, a quote found in the source.

@q What is test-time compute? | Spending more work while answering, to get a better result | The time a test suite takes | Training on more data | The speed of the network | More thinking or more tries is a different lever from a larger model.
@q A reasoning model returns an empty answer. What should you check first? | Whether the output limit was used up by thinking | Whether the prompt is polite | Whether the user is logged in | Whether the logo loads | Thinking counts as output, so a low limit can leave no room for the answer.
@q Code passes the test but does not solve the problem. What is this called? | Reward hacking | Quantisation | Prefill | Streaming | The model found a hole in the check.
@q How should you choose the effort level? | Compare cost per passed task on your own examples | Always use the highest | Always use the lowest | Copy a public leaderboard | The right level depends on your tasks.
@src Chain-of-thought prompting | https://arxiv.org/abs/2201.11903
@src Self-consistency | https://arxiv.org/abs/2203.11171
@src DeepSeek-R1: reasoning through reinforcement learning | https://arxiv.org/abs/2501.12948
`;
DEEP.agent = String.raw`
Agent designs side by side, what a state really holds, how much freedom to give, and why agents get stuck.

## The main agent designs
@clip agent-loop 1 | The loop
@clip agent-designs 3 | Five designs
@clip agent-plan 4 | Plan, and done
@lab types agent | Agent designs | Pick a design and watch the work move. Read what each is good for.

Most working products use **ReAct** with a few extras: a plan kept in a list, a check at the end, and helpers for wide reading. Move to a special design only when your tests show a problem that it solves.

## What the agent carries: state
@clip agent-state 5 | The state
| Part of the state | Example | Where it lives |
| Instructions | Role, limits, format | Start of the context |
| Goal and definition of done | "Refund handled, customer told" | Context, repeated in the plan |
| History | Messages, tool calls, results | Context, shortened over time |
| Work product | A file, a draft, a database row | Outside, in the environment |
| Progress | What is done, what comes next | A file or a database |
| Counters | Steps, money, time | Your code, never the model |

A good test: if the process dies now, could a new one continue from what is stored outside? If not, the state is in the wrong place.

## How much freedom?
@clip agent-freedom 6 | How much freedom?
1. **Suggest:** it drafts, a person does.
2. **Ask each time:** it acts after a yes.
3. **Ask for risky things:** safe actions run alone.
4. **Report after:** it acts, and a person looks at a summary.
5. **Alone within limits:** hard limits in code, and an alarm.

Start low. Move up for one kind of action at a time, when the numbers show that people almost always say yes. The right level depends on **how bad a mistake is and whether it can be undone**, not on how clever the model is.

## When an agent is the wrong tool
@clip agent-when 2 | Do you need one?
- The steps are known and stay the same. Use code or a fixed workflow.
- A wrong answer is very costly and nobody can check it.
- The answer must come in a fraction of a second.
- There is no way to tell success from failure. You could not improve it.
- The volume is so high that even a cheap run is too expensive.

## How agents fail
@clip agent-fail 7 | How agents fail
| What you see | Likely cause | Try this |
| Repeats the same call | The result gives nothing new, or the error is unclear | Better error text. Stop after three equal calls |
| Stops early, "done!" | No clear definition of done | A checklist and a test it must run |
| Wanders away from the goal | The goal is buried under history | Repeat the goal and plan. Shorten the history |
| Does too much | Wide permission, vague request | State the limits. Use smaller tools |
| Invents a tool result | The call failed, or was never made | Compare claims with the real log |
| Works in the demo only | Tested on easy cases | Evaluate on real and ugly inputs |

## Stopping, properly
@clip agent-stop 8 | Stopping well
"The model says it is finished" is only one way to end. Build all of these:

- finished, **and** the check passed
- step, time or money limit reached
- the same action repeated
- the user cancelled
- the model declined, or the output was cut
- it needs a person

In each case, return something useful: what was done, what is left, and where the files are.

~~~A loop with real exits (pseudocode)
while True:
    if state.steps >= MAX_STEPS or state.cost >= BUDGET:
        return stopped("limit", state)
    reply = model(state.context)
    state.count(reply)
    if reply.cut_off or reply.refused:
        return stopped("model", state)
    if not reply.tool_calls:
        ok, problem = check(state)
        if ok:
            return finished(state)
        state.add("Not finished yet: " + problem)
        continue
    for call in reply.tool_calls:
        if state.seen(call) >= 3:
            state.add("You tried this three times. Choose another way.")
        else:
            state.add(run(call))
~~~

@q Which design suits a business process that must be the same each time? | A graph of allowed steps | Tree search | Debate | A bare loop with every tool | You draw the paths, and the model decides only inside them.
@q Where should the count of steps and money be kept? | In your code | In the prompt, updated by the model | In the user’s message | Nowhere | The model can miscount or ignore it. Code cannot.
@q What should decide how much freedom an agent gets? | How bad a mistake is, and whether it can be undone | How new the model is | How long the prompt is | How many users ask for it | Risk matters more than ability.
@q An agent says "done", but the work is half finished. What helps most? | A definition of done that is checked by a test | A higher temperature | A friendlier prompt | Fewer log files | A check decides, not the claim.
@src ReAct | https://arxiv.org/abs/2210.03629
@src Reflexion | https://arxiv.org/abs/2303.11366
@src Building effective agents (Anthropic) | https://www.anthropic.com/engineering/building-effective-agents
`;
DEEP.instructions = String.raw`
How to write, order, test and maintain instructions, from a single prompt to a large agent.

## The layers of a prompt
@clip instr-layers 1 | Who is speaking?
| Layer | Who writes it | How far to trust it |
| System prompt | You, the builder | Your rules |
| Tool names and descriptions | You, or the maker of the tool | Yours if you wrote them. Check others |
| User message | The user | A request, within your rules |
| Documents, web pages, tool results | Anyone | Data only, never orders |

Models are trained to give system instructions priority. This is a strong habit, not a guarantee. Real limits belong in code.

## A structure that works
@clip instr-order 2 | The right order
1. **Who and why:** the role, the reader, and the reason the task exists.
2. **The task,** and what a good result looks like.
3. **Rules,** each with its reason.
4. **What to do when unsure:** ask, say so, or hand over.
5. **Background documents,** clearly marked.
6. **Examples.**
7. **Output format.**
8. **The question,** at the end if the documents are long.

Mark the parts, for example with tags such as ~<policy>~ and ~</policy>~. It helps the model, and it helps you to see what is a rule and what is only data.

## The main techniques
@clip instr-reason 3 | Explain, do not shout
@clip instr-examples 4 | Good examples
@clip instr-split 5 | Split, quote, way out
- **Say what to do, not only what to avoid.** "Write in full sentences" works better than "no bullet points".
- **Give the reason.** "This is read aloud, so avoid symbols" covers cases you did not list.
- **Few-shot examples.** Three to five varied ones. The model copies everything in them, including length and mistakes, so include a difficult case.
- **Split the job.** Two clear calls are often better than one crowded prompt.
- **Ask for evidence first.** Quotes, then the answer.
- **A clear way out.** "If the document does not say, reply NOT FOUND."
- **Calm language.** With modern models, "CRITICAL! ALWAYS!" often leads to rules being applied too widely.

~~~Before
You are a helpful assistant. ALWAYS be accurate!!! NEVER make
mistakes. Summarise the ticket. Keep it short but detailed.
~~~

~~~After
Summarise the support ticket for the engineer who takes over
the case. They have two minutes and have not read it.

Write three parts:
1. The problem, in one sentence, in the customer's own words.
2. What has been tried, and the result of each.
3. The next step you suggest, and why.

Leave out greetings and apologies. If the ticket does not say
which version the customer uses, write "version unknown",
because the engineer must ask for it first.
~~~

## Prompts for agents are different
@clip instr-agent 6 | A prompt for an agent
An agent reads the same instructions through dozens of steps. Add:

- **Persistence:** keep going until the task is finished, or say what blocks you.
- **Limits of the job:** what is included, what is not, what needs a question first.
- **When to use which tool,** in the tool description and not only in the prompt.
- **How to check the work** before saying it is done.
- **How to report:** what was done, what was not, what is uncertain.

Keep the main prompt for things that are always true. Move special knowledge into skills or documents that load when needed.

## Structured output without surprises
@clip instr-output 7 | Fixed form, right content
1. Use the schema feature of your provider.
2. Describe each field. Names and descriptions are part of the prompt.
3. Allow "unknown". A required field without that choice forces the model to invent.
4. Put a short reason **before** the decision field.
5. Check the values in code: dates, sums, ids that must exist.
6. Handle the special endings: cut off, declined, schema not met.

## Working on prompts like an engineer
@clip instr-test 8 | Test every change
1. Collect 20 or more real inputs, including ugly ones.
2. Decide how to score them **before** you change anything.
3. Change one thing. Run all inputs, several times.
4. Read the failures, and fix the cause, not the single example.
5. Save every version, with its score and the model it was made for.
6. Test again when the model changes. Old tricks can harm a newer model. Try removing lines, too.

**Smells of a prompt that has grown old:** rules that contradict each other, a list of forbidden words, warnings about problems nobody remembers, and examples that no longer match the format.

@q Why put a short reason before the decision field? | The decision can then build on the reason | It makes the JSON valid | It hides the reason | It lowers the price | Tokens are written in order, so earlier text can support later text.
@q A required field makes the model invent values. What is a good fix? | Allow "unknown" as a value | Remove the schema | Ask for more fields | Raise the temperature | Give it an honest way out.
@q What do examples teach besides the task? | Length, tone, format and also mistakes | Nothing else | Only the language | The price of tokens | The model copies patterns, wanted or not.
@q When should you test your prompts again? | When the model, the data or the task changes | Never, if they worked once | Only when users complain | Every new year | Prompts are tuned to a situation.
@src Prompting guide (Claude documentation) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview
@src Effective context engineering (Anthropic) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
`;
DEEP.tools = String.raw`
How to design tools that models use well, return the right results, handle many tools, and run them safely.

## One call, all the details
@clip tool-call 1 | One call, all details
1. You send the messages and the tool definitions. The definitions count as input tokens on every request.
2. The model returns one or more requests, each with an id, a name and arguments.
3. The stop reason tells you that it is waiting for tools.
4. Your code checks each request: known tool, valid arguments, allowed for this user.
5. It runs them, side by side when they do not depend on each other.
6. You send back **every** result, each with the matching id, in one message.
7. The model goes on, or answers.

**Common bugs:** a missing result for one of several calls, a result with the wrong id, or running a call whose arguments were cut off by the token limit.

### Steering the choice
Most APIs let you leave the choice to the model, demand some tool, demand one certain tool, or forbid tools. Some newer reasoning models do not accept forced calls. Then you say it in the prompt, and use a strict schema.

## Designing a tool a model can use
@clip tool-design 2 | A tool that fits
- **Build around jobs, not around your API.** One ~schedule_meeting~ is better than ~list_users~, ~list_calendars~ and ~create_event~, if the job is always the same.
- **Say when to use it, and when not.** "For orders after 2024. For older orders use search_archive."
- **Names people understand.** ~customer_email~, not ~ce~.
- **Few choices.** Use fixed lists (enums) instead of free text.
- **Hard to misuse.** Ask for a full date with the year. Give defaults that are safe.
- **No overlap.** If a new colleague could not say which of two tools to use, the model cannot either.

~~~A poor tool and a better one
# poor
{"name": "query", "description": "Runs a query",
 "input_schema": {"type": "object", "properties": {"q": {"type": "string"}}}}

# better
{"name": "search_orders",
 "description": "Find orders of ONE customer. Returns at most 20, newest "
                "first. Use get_order for full details of one order. "
                "Does not include orders from before 2024.",
 "input_schema": {"type": "object",
   "properties": {
     "customer_email": {"type": "string", "description": "Exact address"},
     "status": {"type": "string", "enum": ["open", "sent", "returned", "any"]},
     "detail": {"type": "string", "enum": ["short", "full"],
                "description": "Use short unless you need addresses"}},
   "required": ["customer_email", "status"]}}
~~~

## What to send back
@clip tool-result 3 | What to send back
The result is read by a model with limited room.

- Return names people use, not only internal codes. The model handles "Blue mug" better than a long id. Include the id only if the next call needs it.
- Limit the size. Use pages, filters, and a clear note: "Showing 20 of 340. Add a date to narrow it down."
- Let the model choose between short and full.
- For large data, save a file and return its path and a summary.
- Mark text from strangers as data.

### Errors are instructions
@clip tool-error 4 | Errors that teach
| Poor | Useful |
| Error 400 | date must look like 2026-12-31. You sent "next Friday" |
| Not found | No order 8812 for this customer. Their orders: 8811, 8821 |
| Timeout | The parcel service did not answer in 10 s. Nothing was changed. Try once more, then tell the user |
| Timeout of a payment | The bank did not answer in 10 s. We do not know if the money was sent. Check the payment first, do not pay again |

Always say whether something was changed. The agent has to know if trying again is safe.

## Many tools
@clip tool-many 5 | Too many tools
Definitions of fifty tools can use tens of thousands of tokens, and wrong choices become more common. What to do:

- Remove or merge tools that are rarely used.
- **Tool search:** the model sees a search tool, and loads full definitions only when needed.
- **Code as action:** the model writes a script that calls the tools, so middle results stay out of the context.
- **Helpers with their own tools:** a billing agent sees only the billing tools.

Changing the tool list in the middle of a conversation often breaks the prompt cache.

## Safe to run, safe to repeat
@clip tool-safe 6 | Safe to run twice
- **Read or write?** Mark every tool. Reading can run freely. Writing needs rules.
- **Idempotency key:** the same key a second time does nothing new. Needed for payments, messages and orders.
- **Dry run:** show what would happen, then ask.
- **Time limits, size limits, and limits for each user.**
- **Act with the rights of the user,** not of an administrator.
- **Never build commands by joining text.** Arguments from a model are untrusted input. Use parameters for SQL and lists for shell commands.

## Tools that live with the provider
@clip tool-screen 7 | The last door: the screen
Some APIs offer tools that run on their side, such as web search, code execution or file search. They are quick to start with. Check where the data goes, what it costs per use, and whether you can limit the sites it may visit.

## Computer use, in practice
A loop of screenshot, decision, click or typing, and a new screenshot.

- Use an API or a browser tool that reads the page structure, if there is one. Pixels are the last choice.
- Keep the screen small and the same size each time.
- After each action, check that it worked.
- Give it a separate machine, a separate account and no saved passwords.
- A person confirms payments, messages and anything that cannot be undone.

## How to test your tools
@clip tool-test 8 | Test your tools
Write 20 realistic requests. Look at which tool was chosen, whether the arguments were right, how many calls it took, and how many tokens came back. Then change the names, descriptions and results, and run it again. You can also give the failed transcripts to a model and ask what was confusing.

@q The model makes three tool calls in one reply. What must you send back? | Three results, each with the matching id, in one message | Only the first result | One summary without ids | Three separate conversations | Every request needs its own result.
@q What is the best way to offer 200 tools? | Let the model search for tools and load a few | Put all definitions in every request | Give them numbers as names | Hide the descriptions | It saves tokens and makes the choice easier.
@q A payment call timed out. What makes a second try safe? | An idempotency key | A longer prompt | A higher temperature | Another agent | The service sees the same key and does not charge twice.
@q How should your code treat arguments from a model? | As untrusted input that must be checked | As safe, because the schema matched | As final decisions | As comments | The right shape can still hold a harmful value.
@src Writing tools for agents (Anthropic) | https://www.anthropic.com/engineering/writing-tools-for-agents
@src Tool use (Claude documentation) | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
@src Code execution with MCP (Anthropic) | https://www.anthropic.com/engineering/code-execution-with-mcp
`;
