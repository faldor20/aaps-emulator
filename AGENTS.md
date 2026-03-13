# AGENTS.md
## What is this:
A tool for emulating insulin dosing and the bg effects of that based on logs from AAPS an automated insulin dosing application. 

We control the log format.  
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

# Stack:
- svelte 5
- pnpm
- vitest
- kotlin (for the aaps code)
