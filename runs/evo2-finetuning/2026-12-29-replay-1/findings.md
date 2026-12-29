# Browser replay stopped before upload

On isolated AWS Brev Galaxy 26.2.rc1, the Python replay followed the recorded steps through s1.6 and selected the verified plain S288C FASTA in the browser. It stopped at s1.7 before a new item appeared. The pinned browser client displays **Start**. The script looked for the exact accessible name **Start upload**, used as a tooltip on the inline control.

The post-stop check found the new history empty, with zero jobs, imported workflows or invocations and no guarded dispatch marker. Active Galaxy access logs contained no resumable upload or data-fetch request. No GPU work started. The script's original result is retained in the run record. The exact browser exception was unavailable.

The revised guide uses the visible **Start** label. Any repeat needs its own browser and invocation evidence.
