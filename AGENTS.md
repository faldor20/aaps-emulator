# AGENTS.md
## What is this:
A tool for emulating insulin dosing and the bg effects of that based on logs from AAPS an automated insulin dosing application. 

We control the log format and will not keep compatibility with old versions. When we go from v1 to v2 we will reject v1 and remove any code that was needed for it. 
We are not writing any of the algorithms they are lifted directly from AAPS. we just wrap those algorithms and then use them for emulation.
The user is expected to adjust their settings for aaps and see how those settings changes effect the results.
## Core Priorities

    Performance first.
    Reliability first.

    Currently there are no users so if any change requires rewriting, changing schemas etc don't worry about migrations, backwards compatibility.   
    If code needs a large architectural change or a full rewrite to make it high quality suggest that. Don't hesitate to make sweeping changes in the pursuit of high quality code

If a tradeoff is required, choose correctness and robustness over short-term convenience.
### Maintainability

Long term maintainability is a core priority. If you add new functionality, first check if there are shared logic that can be extracted to a separate module. Duplicate logic across mulitple files is a code smell and should be avoided. Don't be afraid to change existing code. Don't take shortcuts by just adding local logic to solve a problem.

## Planning
When planning you should make sure to search the web for exisiting libraries that could help you implement your plan and avoid writing code. we want to leverage existing projects if possible.
At the end of each plan do a pass considering if your solution is performant. if you see potential performance issues. Alter the plan. Do the same for maintainance, code quality etc.

## Replay branch contract
After the replay split point, original and emulated branches must remain logically separate. They may share immutable frame inputs and fixed non-loop events from the log, but they must not share mutable post-split state such as loop-controlled treatment history, active temp state, glucose replay state, IOB evolution, or emitted SMB/temp basal decisions. If settings are unchanged, parity must come from both branches computing the same result independently, not from copying mutable state between branches. See `REPLAY_BRANCH_CONTRACT_AND_PLAN.md` for the detailed contract and implementation plan.

# Stack:
- svelte 5
- pnpm
- vitest
- kotlin (for the aaps code)
- nix (flake provides pnpm and such) 

# Commands
(This repo uses nix, if you are not in the nix env with direnv, use  `nix develop`)
```
pnpm run test

pnpm run dev

    
```
