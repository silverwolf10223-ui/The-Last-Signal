from pathlib import Path
r=Path('project/android/app/src/main/assets')
def edit(p,a,b):
 s=p.read_text();assert a in s,(str(p),a[:180]);p.write_text(s.replace(a,b,1))
p=r/'polish.js'
edit(p,"return root.Living?root.Living.people(s,a):a;","const trader=root.Market?.person(s,'caravan');if(trader)a.push(trader);return root.Living?root.Living.people(s,a):a;")
p=r/'simulation.js'
edit(p,"root.Settlement?.hour(s);","root.Settlement?.hour(s);root.Market?.hour(s);root.Living?.urgentHour(s);")
p=r/'expansion.js'
edit(p,"if(root.Discovery&&!root.Discovery.valid(x))throw Error('Invalid treasure or blueprint data.');","if(root.Discovery&&!root.Discovery.valid(x))throw Error('Invalid treasure or blueprint data.');if(root.Market&&!root.Market.valid(x))throw Error('Invalid merchant data.');")
p=r/'index.html'
edit(p,'<script src="render.js"></script>','<script src="market.js"></script><script src="render.js"></script>')
edit(p,'</body>','<script src="market-ui.js"></script></body>')
edit(p,'</style>','.nf-trade-select{display:flex;gap:8px;flex-wrap:wrap}.nf-trade-select select{flex:1;min-width:130px}</style>')
for n in ['market.js','market-ui.js']:(r/n).write_text((Path('worlds-market')/n).read_text())
