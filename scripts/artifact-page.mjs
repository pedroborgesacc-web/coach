// Página do artifact: só o conteúdo (o Claude acrescenta o resto do documento)
import { writeFileSync } from 'node:fs'
writeFileSync('dist-artifact/coach.html', `<title>Coach do Pedro</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#f8fafc">
<link rel="stylesheet" href="app.css">
<div id="root"></div>
<script type="module" src="app.js"></script>
`)
console.log('dist-artifact/coach.html')
