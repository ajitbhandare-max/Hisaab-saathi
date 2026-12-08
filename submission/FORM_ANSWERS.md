# Google Form answers (draft, edit to sound like you)

**Project title:** Hisaab Saathi
**Track:** Product

Fill the `[ ]` brackets with numbers you actually measured (see DEMO_CHECKLIST.md, section "Your evidence numbers"). Do not submit invented numbers.

---

**Q1. What real problem are you solving?**

Construction and daily-wage workers who are not paid by a contractor rarely know what to write, who to give it to, or how much exactly is owed. Their proof is a pocket diary with tick marks and an advance noted in a corner, and their agreement is spoken. Most give up, or pay a typist or agent [₹X] to write one letter. Hisaab Saathi turns a spoken account and a diary photo into a checked wage total, a polite message for the contractor and a complaint letter to the Labour Officer, in [Y] seconds of AI time instead of [X] hours of finding help.

**Q2. Who is the problem for?**

Migrant and local daily-wage construction workers (masons, helpers, painters) in Hindi- and Marathi-speaking cities, who keep their own diary and work through a contractor. Tested with [N] made-up cases based on one site in Pune (dummy data only). Useful as a free tool for labour-rights volunteers and legal-aid camps who help such workers.

**Q3. How does your solution use AI?**

Gemini does the reading and writing: (1) vision and language read a photo of a handwritten diary plus a Hindi/Marathi/mixed account, count worked days, notice when the worker's "1 to 20 October" disagrees with the 17 ticks in the diary, and extract contractor, rate and advance; (2) after the worker checks the facts, Gemini drafts the contractor message, a formal complaint letter in English and the worker's language, and an evidence checklist. A form cannot read a smudged diary or free speech. Plain code does the sum (days × wage − received) and checks that every letter carries that exact amount, so AI never changes the money. The worker confirms every fact and signs; a Labour Officer decides.
