#!/usr/bin/env python3
"""Check local dependencies for the static presentation site. No pip packages required."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote,urljoin,urlsplit

ROOT=Path(__file__).resolve().parents[2]
# This archived page already lacks its provider's embed script in the input repository.
KNOWN_MISSING={('standalone-html/weather/index.html','standalone-html/weather/embed.min.js')}

class Dependencies(HTMLParser):
    def __init__(self,text):
        super().__init__();self.urls=[];self.feed(text)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in {'script','img','iframe','source'} and a.get('src'):self.urls.append(a['src'])
        if tag=='a' and a.get('href'):self.urls.append(a['href'])
        if tag=='link' and 'stylesheet' in a.get('rel','').split():self.urls.append(a['href'])
        if a.get('data-markdown'):self.urls.append(a['data-markdown'])


def run():
    excluded={'.git','.github','node_modules','_preview','playwright-report','test-results'}
    public=lambda p:not any(part in excluded for part in p.relative_to(ROOT).parts)
    errors=[];known=[];checked=set();html=[p for p in ROOT.rglob('*.html') if public(p)]
    def target(url,source):
        if url.startswith(('data:','#','http:','https:','//')):return
        path=unquote(urlsplit(urljoin('/'+source,url)).path).lstrip('/')
        if source.startswith('standalone-html/'):
            folder = source.split('/')[1]
            if not path.startswith(f'standalone-html/{folder}/'):
                errors.append(f'{source} depends on another directory: {url}')
        candidate=ROOT/path
        if candidate.is_dir():candidate/='index.html'
        checked.add(path)
        if not candidate.is_file():
            if (source,path) in KNOWN_MISSING:known.append(source+' -> '+path)
            else:errors.append(source+' -> '+url)
    for f in html:
        source=f.relative_to(ROOT).as_posix()
        for url in Dependencies(f.read_text()).urls:target(url,source)
    for f in ROOT.rglob('*.css'):
        if not public(f):continue
        source=f.relative_to(ROOT).as_posix()
        for url in re.findall(r'url\(\s*[\'\"]?([^\)\'\"\s]+)',f.read_text()):target(url,source)
    for name in ['index.html','ailab.html','gpt2org_elfeed.html']:
        text=(ROOT/'slides'/name).read_text()
        if text.count('reveal-deck.js')!=1:errors.append('Missing/duplicate common bootstrap: '+name)
    for name in ['datascience.md','ailab.md','gpt2org_elfeed.md']:
        text=(ROOT/'slides'/name).read_text()
        for url in re.findall(r'https?://[^\s"<>)]*?\.(?:png|jpe?g|gif|svg)\b',text,re.I):
            if not url.startswith('https://media.yanshuo.site/'):
                errors.append('Unmigrated image in '+name+': '+url)
    if errors:raise SystemExit('\n'.join(sorted(set(errors))))
    print(f'PASS: {len(html)} HTML pages; {len(checked)} local dependencies; common deck bootstrap')
    if known:print('Existing archived-page missing dependency: '+', '.join(known))
if __name__=='__main__':run()
