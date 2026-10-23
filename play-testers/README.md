# Google Play 互测登记与名单工具

Online tool: https://17710157741.github.io/play-testers/

Shared registration: https://docs.qq.com/sheet/DTFFSUkhRTWhmb3ZI?tab=000001

The shared sheet is hosted by Tencent Docs. This GitHub Pages directory contains the static conversion page and unfilled XLSX/CSV templates. Uploaded files and pasted emails are processed only in the visitor's browser; the page has no backend or submission endpoint.

Input: complete seven-column registration CSV/TSV with an email header, or a single email column. Output: one unique email per line, UTF-8 without BOM, no header. Empty email rows are skipped. Invalid entries block export. Template files must remain free of collected tester emails.

No build step or third-party script is required.
