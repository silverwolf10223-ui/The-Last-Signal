# Existing regression scenarios accept the default avatar when entering a new save.
# This edits only temporary Playwright tests, not distributed game files.
import re,sys
from pathlib import Path
p=Path(sys.argv[1])
s=p.read_text()
pattern=r"(await\s+(\w+)\.getByRole\('button',\{name:'Continue adventure'(?:,exact:true)?\}\)\.click\(\);)"
def setup(m):
    page=m[2]
    return m[1]+f"if(await {page}.locator('#panel.nf-studio').isVisible())await {page}.getByRole('button',{{name:'Apply and enter world',exact:true}}).click();"
s=re.sub(pattern,setup,s)
# Creator-specific existing tests deliberately exercise a new setup before gameplay.
if p.name=='file-render-test.cjs':
    s=s.replace('NFAdvancedAppearance()','(s.world.characterSetupComplete=false,NFAdvancedAppearance())')
    s=s.replace("await page.getByRole('button',{name:'Apply and inspect in world',exact:true}).click();","await page.getByRole('button',{name:'Apply and inspect in world',exact:true}).click();await page.getByRole('button',{name:'Apply and enter world',exact:true}).click();")
    s=s.replace('x.naturalWidth===240','x.naturalWidth===360')
if p.name=='model-audit.cjs':
    s=s.replace('()=>NFCharacterStudio()','()=>{s.world.characterSetupComplete=false;NFCharacterStudio();}')
if p.name=='budget-audio-ui-test.cjs':
    s=s.replace('()=>NFCreator()','()=>{s.world.characterSetupComplete=false;NFCreator();}')
    s=s.replace("if(await resume.isVisible())await resume.click({timeout:1500});","if(await resume.isVisible())await resume.click({timeout:1500});if(await page.locator('#panel.nf-studio').isVisible())await page.getByRole('button',{name:'Apply and enter world',exact:true}).click({timeout:1500});")
p.write_text(s)
