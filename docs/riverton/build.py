"""Build the Riverton review packet. Run from this directory with Python, ReportLab and DejaVu fonts."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
from math import sin,cos,atan2,pi
for face,variant in [('body',''),('strong','-Bold'),('display','Condensed-BoldOblique')]:
 pdfmetrics.registerFont(TTFont(face,'/usr/share/fonts/truetype/dejavu/DejaVuSans'+variant+'.ttf'))
ink='#102845';sea='#005D82';gold='#FCCA39';black='#121212';pale='#EEF5F8'
def txt(x,y,s,n=12,font='body',color=ink,mid=False):
 w=pdfmetrics.stringWidth(s,font,n)
 if mid:x-=w/2
 assert x>=26 and x+w<587,(s,x,w)
 c.setFillColor(color);c.setFont(font,n);c.drawString(x,792-y,s)
def para(y,s,n=12,font='body',x=39,w=532):
 for l in simpleSplit(s,font,n,w):
  txt(x,y,l,n,font);y+=n*1.36
 return y
def rect(x,y,w,h,col=None,stroke=ink,r=0,l=1):
 c.setLineWidth(l);c.setFillColor(col or 'white');c.setStrokeColor(stroke or ink)
 c.roundRect(x,792-y-h,w,h,r,fill=bool(col),stroke=bool(stroke))
def path(pts,width=1,color=ink):
 c.setLineWidth(width);c.setStrokeColor(color);c.setLineJoin(1);p=c.beginPath();p.moveTo(pts[0],792-pts[1])
 for x,y in zip(pts[2::2],pts[3::2]):p.lineTo(x,792-y)
 c.drawPath(p)
def arrow(x,y,u,v,col=black,width=1.6,size=7):
 path([x,y,u,v],width,col);a=atan2(v-y,u-x)
 for d in [-.55,.55]:path([u,v,u-size*cos(a+d),v-size*sin(a+d)],width,col)
def tube(pts,w=14,fill='white'):
 path(pts,w+3,black);path(pts,w,fill)
def scene(idx,x,y,w):
 a,b,iw,ih,f=[(0,665,1122,1402,'primary'),(797,1402,1122,1402,'primary'),(65,569,1254,1254,'secondary'),(750,1190,1254,1254,'secondary')][idx]
 k=w/iw;h=(b-a)*k
 c.saveState();p=c.beginPath();p.rect(x,792-y-h,w,h);c.clipPath(p,stroke=0)
 c.drawImage('art/'+f+'.png',x,792-y-(ih-a)*k,w,ih*k);c.restoreState()
 return y+h
def header(grade,num,title):
 rect(38,30,7,27,gold,None)
 txt(52,42,'UNDER PRESSURE',12,'display');txt(52,56,'KIDS    /    RIVERTON' if num<3 else 'USA    /    RIVERTON',10,'strong',sea)
 txt(224,50,'FIELD BOOK     /     '+('%02d'%num),10,'strong',sea)
 rect(454,30,120,27,None,ink,6,1.4);txt(514,48,'GRADES  '+grade,11,'strong',ink,True)
 path([38,67,574,67],1.5)
 txt(38,104,title,26,'display')
def foot(slug):
 path([38,736,574,736]);txt(38,753,'RIVERTON    /    ILLUSTRATION PROOF     •     '+slug,9,'strong',sea)
 txt(399,753,'Name ____________________',10)
 c.showPage()
def rule(y):path([39,y,572,y],.7)
def question(y,s):return para(y,s,11.4,'strong')
def make(file,title):
 global c
 c=Canvas(file,pagesize=(612,792));c.setTitle(title);c.setAuthor('Under Pressure USA')
make('Riverton-samples.pdf','Riverton • Four illustrated lessons for review')
header('K–2',1,'How does water get to my tap?')
para(132,'The tower stores clean water up high. A big pipe called a water main carries water under the street.',14)
y=scene(0,38,171,536)
tube([138,y,138,568,530,568],20)
tube([492,568,492,y],11)
path([492,565,492,552],11,"white");rect(527,554,9,28,"white",black,2,2)
for x in (175,386):
 rect(x,553,10,30,'white',black,2,1.8)
arrow(220,568,272,568);arrow(420,568,457,568)
txt(305,608,'Water main',15,'strong',black,True)
path([305,590,305,580],1.5)
txt(38,650,'1   Color the tower and the house.',17,'strong')
txt(38,684,'2   Start at the tower. Trace the path to the house.',16,'strong')
txt(68,712,'Where does the pipe get smaller?',14)
foot('WATER DELIVERY')
header('3–5',2,'Do all drains lead to one place?')
para(129,'Riverton has separate pipes. A sanitary sewer carries used water from buildings. A storm drain takes in rain from the street. Here, rain flows to a creek without going through the wastewater plant.',12)
scene(1,39,183,534)
txt(40,500,"Use both terms     /     sanitary sewer     •     storm drain",11,"strong",sea)
question(522,'1   Draw an arrow from each box to the right place. Label each route.')
for x,w,s in [(42,120,'Sink'),(440,130,'Street grate')]:
 rect(x,539,w,32,None,black,6,1.5);txt(x+w/2,560,s,12,'strong',black,True)
for x,w,s in [(42,120,'Creek'),(364,206,'Wastewater plant')]:
 rect(x,637,w,30,None,black,6,1.5);txt(x+w/2,657,s,12,'strong',black,True)
question(690,'2   Why should paint stay out of the street grate?')
rule(721)
foot('SEPARATE SEWERS')
header('6–8',3,'Where could the sewer be blocked?')
para(129,'A and B report backups. C drains normally. Assume one blockage. Arrows show the usual flow. A crew has not inspected the pipe yet.',12)
for x,s in [(110,'A   /   BACKUP'),(305,'B   /   BACKUP'),(503,'C   /   NORMAL')]:txt(x,178,s,10,'strong',sea,True)
y=scene(2,39,185,534)
# Schematic side section. Offset real junction geometry is simplified to a single plane.
for x in [110,306,502]:
 h=432+(x-110)*.065
 tube([x,y,x,h-15,x+15,h],8)
 arrow(x,y+3,x,y+14,black,1,4)
tube([59,428.7,569,461.85],13)
for x in [110,306,502]:
 h=432+(x-110)*.065
 path([x+4,h-11,x+14,h-1],8,"white")
for x in [191,383,541]:
 h=432+(x-110)*.065
 arrow(x-15,h-1,x+15,h+1)
for x in [250,461]:
 h=432+(x-110)*.065
 rect(x-4,h-10,8,20,'white',black,1)
txt(60,413,'Branch',10,'strong');path([101,409,105,409],1)
rect(55,419,7,19,'white',black,1,1.3)
for xx,yy,vv in [(189,417,'W'),(393,425,'X'),(547,443,'Y')]:txt(xx,yy,vv,13,'strong',black,True)
txt(40,484,'Street sewer',11,'strong');path([122,480,147,472,147,446])
txt(567-104,486,'To plant  →',11,'strong')
txt(39,515,'A branch joins a larger pipe. Downstream means in the direction of flow.',11)
txt(39,535,'A backup happens when wastewater rises where it should drain away.',11)
question(570,'1   Circle the section (W, X or Y) you would ask the crew to check. Use “downstream” to explain why.')
rule(626);rule(650)
question(677,'2   What new evidence would make you consider a different section?')
rule(715)
foot('SEWER COLLECTION    /    NOT TO SCALE')
header('9–12',4,'Why does the hill matter?')
para(130,'Two pressure gauges sit on the same water main. The pipe has the same diameter at both gauges. There is no pump or control valve between them.',12)
scene(3,39,163,534)
tube([49,395,234,395,427,294,568,294],10,'#B8E2F3')
for x,y in [(94,395),(497,294)]:
 rect(x-6,y-9,12,18,'white',ink,2,1.6);rect(x-3,y-3,6,6,ink,None,2)
for x in [155,190,455,547]:
 h=395 if x<234 else 294
 rect(x-3,h-8,6,16,sea,ink,1)
c.setDash(4,3);path([100,395,544,395],.8);path([505,294,546,294],.8);c.setDash()
arrow(531,348,531,304);arrow(531,350,531,395)
rect(501,336,61,22,'white',None)
txt(531,351,'50 ft',12,'strong',ink,True)
txt(87,422,'A   /   LOWER',10,'strong',sea,True)
txt(443,337,'B   /   UPPER',10,'strong',sea,True);path([479,334,497,306])
arrow(317,378,386,342,sea,2)
txt(298,409,'Flow during test 2 only',10,'strong',sea)
txt(39,449,'GAUGE READINGS     /     psi = pounds per square inch',11,'strong')
for y,v in [(462,['Test','Lower A','Upper B']),(488,['1    Static pressure (no flow)','60 psi','Calculate']),(514,['2    Steady uphill flow','60 psi','33 psi'])]:
 rect(39,y,534,26,pale if y==462 else None,ink,0,.6)
 for x,s in zip([48,326,454],v):txt(x,y+18,s,11,'strong' if y==462 else 'body')
para(562,'Elevation means height above a shared level. For fresh water, allow 0.433 psi per foot of rise. Moving water also loses pressure to friction along the pipe and through fittings.',11)
question(612,'1   What is the static pressure at B? Show units and keep two decimal places.')
rule(647)
question(674,'2   During flow, how much pressure loss remains after allowing for the rise? What could explain that loss?')
rule(719)
foot('WATER PRESSURE    /    PROFILE NOT TO SCALE')
c.save()
make('Illustration-standard.pdf','Under Pressure USA • Curriculum illustration standard • v1.0')
def heading(i,t):
 rect(39,32,9,26,gold,None);txt(56,49,'UNDER PRESSURE USA    /    RIVERTON',13,'display')
 txt(410,48,'ART STANDARD    /    1.0',11,'strong',sea)
 path([39,69,573,69],1.5);txt(39,106,t,25,'display')
def note(y,title,s,x=39,w=530):
 txt(x,y,title,13,'strong',sea);return para(y+20,s,11.6,'body',x,w)
def end(i):
 path([39,735,573,735]);txt(39,754,'CURRICULUM    /    PRODUCTION GUIDE',10,'strong',sea);txt(508,754,'0%d   /   04'%i,10,'strong')
 c.showPage()
heading(1,'The Riverton drawing standard')
para(137,'A student should be able to point to something in the picture that helps answer the question. Start with that action. Build the street, cutaway and characters around it.',13)
scene(0,40,207,260);scene(1,312,218,257)
note(396,'01    Start with the book','Use the Bolt’s Workshop hidden-object page for ink, expression and equipment detail. Use the activity book cover and character portraits to check silhouettes and color. The careers poster guides full-color scenes. Verify equipment and safety separately.')
note(505,'02    Keep the cast recognizable','Drip has one tapered drop-shaped head, expressive brows, gloves, boots and a droplet on his suit. Bolt has a rounded visor, disc ears, antenna, jointed limbs and a lightning badge. Piper wears a hoodie, jeans and sneakers with long, wavy hair. Follow the reference proportions. Keep badges legible and limbs anatomically consistent.')
note(630,'03    Give each guide a job','Drip points to a route. Bolt notices a mechanical detail. Piper connects an everyday question to the system. Keep children on safe ground. Leave the cast out when it would obscure a measurement or give away the answer.')
end(1)
heading(2,'How the drawing grows with the reader')
for i,(t,s) in enumerate([
('K–2    /    Trace and color','Use one action and a large silhouette. Keep the outline continuous enough for a finger to follow. Leave the tank, house and pipe open for crayons. Read the prompt aloud.'),
('3–5    /    Name and connect','Show two familiar objects in their real setting. Define each term before asking the child to draw a route. Leave a clear gap for lines and labels. Check whether local sewers are separate or combined.'),
('6–8    /    Read a cutaway','Pair reports above ground with the actual branches below. Show normal flow, even in a fault exercise. Leave the suspected blockage unmarked. Ask for evidence and a second possibility.'),
('9–12    /    Interpret a profile','Use a measured reference, pressure taps, units and explicit operating conditions. Separate static readings from flowing readings. Use color only when it clarifies the system. No mascot needed.')]):
 y=150+143*i
 scene(i,39,y,168)
 note(y+3,t,s,224,348)
txt(39,714,'Keep the reasoning task intact when adapting a scene for another grade.',11,'strong')
end(2)
heading(3,'Drawing and print specifications')
note(147,'Format and lettering','US Letter, portrait, 612 × 792 points. Leave at least 36 points on each edge. Use DejaVu Sans Condensed Bold Oblique for headlines and DejaVu Sans for instructions. Set younger readers’ text at 14–18 pt, older readers’ at 11–13 pt, technical labels at 10 pt or larger. Keep live text out of raster artwork.')
for j,(s,w) in enumerate([('Silhouette',2.4),('Equipment',1.5),('Leader',.9),('Writing rule',.7)]):
 x=40+j*137;path([x,265,x+108,265],w,black);txt(x,287,s,11,'strong');txt(x,304,str(w)+' pt',10)
note(342,'Ink and detail','Use rounded joins, clear white interiors and fewer marks near labels. Reserve fine lines for joints, fittings and reference marks. Allow at least 24 pt between handwriting rules. Keep coloring areas broad. Avoid gray washes, heavy shadow and tiny textures on student pages.')
for j,(s,col) in enumerate([('Navy',ink),('Water',sea),('Signal',gold),('Ink',black)]):
 x=40+j*137;rect(x,447,111,20,col,None,3);txt(x,486,s+'  '+col,9.5,'strong')
note(528,'Color and access','Use the original blue suit, orange casing and purple hoodie in color character work. Pair any colored flow route with an arrow and a label. Test in grayscale. Keep line art vector where possible. Target 300 pixels per inch at final size for finished raster scenes and 600 for fine monochrome work.')
note(647,'Output','Keep the student PDF separate from the key. Retain the editable diagram and its source assets. Name each file by grade, topic and role. Test a classroom copier before approving a full print run.')
end(3)
heading(4,'Before a lesson goes live')
note(145,'Teaching check','Write the question and answer before drawing. Cover the text and trace the route with a finger. Cover the picture and ask what evidence disappears. Remove anything that blocks the answer or draws attention away from it.')
note(243,'Field check','Trace every branch to a real connection. Mark flow direction, elevation references and units. Distinguish a junction from a crossing. State where a view is schematic. Check access, protective equipment, traffic separation, barriers and excavation protection with an experienced reviewer. Never use a picture as work authorization.')
note(362,'Proof answers    /    Keep these off the student sheet','01   Water leaves the tower through the main and enters the smaller house connection.\n02   The sink leads to wastewater treatment. In this separate system, paint at the street grate could reach the creek.\n03   Check X after A and B join and before C. A report from C would shift attention farther downstream. The map is a clue, not proof.\n04   At rest, 60 − (50 × 0.433) = 38.35 psi. During flow, the remaining loss is 38.35 − 33 = 5.35 psi. Include friction and fittings.')
note(557,'Approval record','Verify the picture, student directions and answer key as a set. Record reviewer names and the revision date before replacing live files.')
for j,l in enumerate(['Teacher','Water professional','Art and print review']):
 txt(40,638+30*j,l,11,'strong');path([183,640+30*j,570,640+30*j],.7)
end(4);c.save()
# Render phone previews of the finished pages, preserving the PDFs for print.
import fitz
for pdf in ('Illustration-standard','Riverton-samples'):
 doc=fitz.open(pdf+'.pdf')
 assert len(doc)==4
 for i,page in enumerate(doc):
  assert page.get_text().strip()
  if pdf=='Riverton-samples':
   page.get_pixmap(matrix=fitz.Matrix(2,2)).save('sample-%s.png'%(i+1))
