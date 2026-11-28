"""Собирает весь прототип в один файл dist/energo-sd.html (для отправки файлом или офлайн-показа)."""
import pathlib,re
d=pathlib.Path(__file__).parent
h=(d/'index.html').read_text()
h=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(d/m.group(1)).read_text()+'</style>',h)
h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>\n'+(d/m.group(1)).read_text()+'</script>',h)
(d/'dist').mkdir(exist_ok=True);(d/'dist'/'energo-sd.html').write_text(h);print('dist/energo-sd.html',len(h))
