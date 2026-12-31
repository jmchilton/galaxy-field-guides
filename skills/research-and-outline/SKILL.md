---
name: research-and-outline
description: Decide whether a new Galaxy guide is needed, and write its outline from sources. Use at the start of a new guide, or to check an existing outline before running it.
---

# Research and outline

You produce an outline that another agent can run in Galaxy, and a list of sources. You don't write the guide.

## 1. Is a guide needed?

Search the [GTN](https://training.galaxyproject.org/), [galaxyproject.org](https://galaxyproject.org/), [docs.galaxyproject.org](https://docs.galaxyproject.org/) and [Galaxy Help](https://help.galaxyproject.org/). Write down where you looked, which version, and what you found.

If good material exists, link to it. You may teach Galaxy basics again in your own words, because the reader needs them where they are used. For the science behind a method, link instead of teaching it again. Write in the outline where the guide overlaps existing material. Never copy or lightly reword GTN text, and if the guide follows a GTN tutorial closely, name it and its authors. If nothing would be new for the reader, say so and stop.

A guide must be about something a reader can do in Galaxy, with a result a script can check in Galaxy's state. News and opinion belong elsewhere.

The reader is a bench scientist (goal 40 in `planning/DESIGN_GOALS.md`): no command line, no programming. If the guide is for a different reader, name that reader at the top of the outline and of the page.

## 2. Choose the question and the data

- Start from a question a scientist would ask, not from a tool.
- Prefer public data with a license, a stable address and a published study. Small enough to finish: under an hour of computing, under 1 GB of downloads.
- If the outline has an optional part with its own tools, time or server, plan it as a second guide.
- Read the study as far as your claims need. Record how far: full, partial, abstract or record.
- Check sample labels against the archive record. Two sources can disagree.
- Work out the main results yourself from the data where you can, outside Galaxy. This is the independent check on the Galaxy run later.

## 3. Write the outline

Put it in `planning/guides/<slug>/OUTLINE.md`, with `SOURCES.md` beside it. Use the three outlines there as models. Cover:

1. The question, who it is for, and why this data
2. Draft metadata, with the fields in `docs/CONTENT.md`
3. The study, samples, files, sizes, checksums and licenses
4. Each section: what the reader does, the idea it teaches, the expected result, the likely mistakes, a question. Then the final task ("Your turn") with its answer, because its state check needs one too
5. What the result can and can't show
6. Tools, versions and features needed, and which public servers have them. Look at `/api/configuration` of each server too, not only at its version and tools, because a feature can be switched off there. `/api/version` doesn't give the exact build. `curl -sI https://<server>/static/client_build_hash.txt` shows the day its web pages were built, so you can tell whether a fix can be in them
7. How a reader could do it by talking to Orbit (`docs/ORBIT.md`): which decisions stay with the reader, and which steps Orbit may not manage, such as an import that needs the interface
8. Open problems

Mark every fact as **checked** (say how) or **unverified**. Expected results stay unverified until the exploratory run.

## Done when

Someone else could run the analysis from the outline, and each expected result says where it came from. Next: `skills/exploratory-run`.
