"""Build the 20 Riverton worksheet and teacher plan pairs. See README.md."""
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
def header(grade,num,title):
 rect(38,30,7,27,gold,None)
 txt(52,42,'UNDER PRESSURE',12,'display');txt(52,56,'KIDS    /    RIVERTON' if g<2 else 'USA    /    RIVERTON',10,'strong',sea)
 txt(224,50,('TEACHER PLAN   /   ' if teacher else 'FIELD BOOK     /     ')+('%02d'%num),10,'strong',sea)
 rect(454,30,120,27,None,ink,6,1.4);txt(514,48,'GRADES  '+grade,11,'strong',ink,True)
 path([38,67,574,67],1.5)
 txt(38,104,title,26,'display')
def foot(slug):
 path([38,736,574,736]);txt(38,753,'RIVERTON    •     '+slug,9,'strong',sea)
 txt(399,753,'Name ____________________',10)
 c.showPage();c.save()
def rule(y):path([39,y,572,y],.7)
def question(y,s):return para(y,s,11.4,'strong')
from pathlib import Path
grades=['K–2','3–5','6–8','9–12']
topics=['Water sources','Drinking water treatment','Getting water to people','Sewer pipes','Wastewater treatment']
slugs=['sources','drinking','delivery','sewers','wastewater']
# Each entry: question, terms, case, two tasks, two model answers, transfer question and sample response
data="""Where does our water come from?|Lake / Water surrounded by land.|Rain falls on Riverton. Some lands in a lake. The town takes water from the lake to a place that cleans it.|Color the lake. Draw rain falling into it.|Point to where a fish could swim.|Look for rain reaching the lake, not just the hill.|The fish swims in the lake. The town and fish share the same water source.|Can we drink straight from the lake? / No. Water needs to be made safe first.
Who cleans our water?|Filter / Something that catches bits of dirt.|A filter catches dirt. Clear water can still have germs. Workers treat the water to kill germs.|Color the little stones in the filter.|Circle the bits of dirt caught at the top.|The stones form a layer that water can pass through.|The dark shapes above the stones are bits of dirt. Some germs can still get through.|Does clear mean safe to drink? / No. Workers treat and test the water.
How does water get to my tap?|Water main / A big pipe that carries water.|A tower holds clean water up high. Water can flow down into the main. A smaller pipe brings water to a house.|Color the tower and the house.|Trace the pipe from the tower to the house.|Point out the wide tank at the top. The legs hold it up.|Start at the tank, follow the pipe down, across and up into the house.|What can you do with tap water? / Wash hands, for example.
Where does bathwater go?|Sewer / A pipe that carries used water away.|When you pull the plug, bathwater goes down a drain. In Riverton it goes through a sewer to a plant for cleaning.|Color the tub. Add soap bubbles.|Trace the way from the tub to the big pipe.|Let children draw bubbles above the water line.|Follow the drain under the tub down to the sewer. This is a different pipe from the one bringing clean water in.|Where does the sewer take the water? / To a plant for cleaning.
What happens to dirty water?|Tank / A big container that holds water.|At the plant, some heavy bits sink to the bottom of a tank. Workers take them out. There is more cleaning to do.|Color the water above the heavy bits.|Circle what sank to the bottom.|Color the space below the wavy line and above the pieces at the bottom.|The pieces rest on the tank floor. They did not vanish.|Is the water ready to drink? / No. This is only one cleaning step.
What is under the ground?|Surface water / Water in a lake or river.|Groundwater / Water filling spaces in rock or soil below ground.|Riverton uses a lake. A nearby farm pumps water from a well. A well is a hole made to reach water below the ground.|Label the lake and the water below ground using both terms.|Draw a line from the well to the water it reaches.|Lake = surface water. Water in spaces between rocks = groundwater.|The well reaches the underground layer. Both sources need protection and testing.|Does a well always give safe water? / No. Things we cannot see can enter it.
What can a filter miss?|Filtration / Passing water through material to catch particles.|Disinfection / Treating water to kill or disable harmful germs.|At this plant, dirt clumps together and settles. Water then passes through a filter. Next the plant uses a disinfectant to control germs.|Label the two blank boxes on the diagram. Color the box that catches particles.|A glass looks clear. What could still be in it? Explain why both steps matter.|First filtration, then disinfection. Color the first blank box.|Tiny germs may remain. Removing particles helps the next step work. The plant also tests its water.|What can your eyes tell you? / You can see cloudiness but cannot prove safety.
Who shares the main?|Water main / A large pipe carrying treated water along a street.|Service line / A smaller pipe connecting a building to the main.|The tank supplies two buildings. A and B have their own small pipes. The park wants a drinking fountain too.|Trace the main. Draw a new service line to the star for the park.|Only A loses water. Which pipe would you ask the operator about first? Why?|Trace the long pipe below both buildings. A new branch should join the main to the star.|Ask about A’s branch because B still gets water. A problem inside A is also possible.|Both buildings lose water. What do they share? / The main and the supply.
Do all drains lead to one place?|Sanitary sewer / A pipe that carries used water from buildings.|Storm drain / An opening that takes in rainwater from streets.|Riverton has separate pipes. The sink drains to a wastewater plant. Rain that enters the street grate flows to a creek without going through that plant.|Draw arrows from the sink and street grate to their destinations. Label the two routes.|Why should paint stay out of the street grate?|Sink to wastewater plant by sanitary sewer. Street grate to creek by storm drain.|Paint could reach the creek and harm wildlife. Ask an adult about local disposal rules.|Is every town like Riverton? / No. Some have combined sewers.
How does a plant catch waste?|Screen / A barrier with gaps that catches large objects.|Settling / Letting heavier particles sink in slow water.|A rag and tiny grains of grit arrive at the plant. The rag is wider than the gaps in the screen. The grains fit through and sink in a slow tank.|Draw the rag and the grit where the plant catches them.|Why does the plant need more than a screen?|The rag stays against the bars. The grit reaches the bottom of the tank.|Small pieces fit through the screen. Other steps treat dissolved waste and germs.|What would float instead of sink? / Oil can float and may need skimming.
Which rain reaches the intake?|Watershed / Land that drains toward a shared outlet.|Runoff / Water flowing over the ground.|Intake / Where water enters a supply system.|After rain, muddy runoff follows the arrows. Brook A joins the river above the intake. Brook B joins below it. Assume the river flows only as shown.|Trace the route that can carry mud to the intake. Explain your choice using runoff and intake.|Would a sample at the intake tell you whether Brook B is muddy? Where else would you sample?|Runoff from A can reach the intake because it joins upstream. B joins downstream.|No. Ask for a sample from B before it meets the river. Compare both brooks after the same storm.|Who needs the map? / A water operator planning where to check source water.
Why measure cloudy water?|Turbidity / A measure of cloudiness from particles in water.|Filtration / Removing particles by passing water through a material.|Disinfection / Killing or disabling harmful germs.|A plant measures cloudiness in nephelometric turbidity units (NTU). Higher numbers mean cloudier water. Samples are from the same batch. These numbers are for practice.|How much did turbidity fall during settling and during filtration? Include units.|Why can’t the last reading tell you whether disinfection worked? Use two key terms.|Settling reduced turbidity by 18 minus 6 = 12 NTU. Filtration reduced it by 6 minus 1 = 5 NTU.|Turbidity measures cloudiness. It does not count live germs or measure disinfection. Operators need separate checks.|Did settling remove more NTU here? / Yes. That does not make the filter optional.
Can the tank keep up?|Storage / Water kept for later use.|Demand / Water customers use in a set time.|Flow rate / Volume moving per unit of time.|A tank holds 900 gallons at noon. For ten minutes, 40 gallons enter every minute and customers use 55 gallons each minute. There are no other flows.|Find the change in storage each minute. How much water is left at 12:10?|At 12:10 demand falls to 40 gallons per minute. Will storage rise, fall or stay level? Explain.|The tank loses 55 minus 40 = 15 gallons per minute. In ten minutes it loses 150 gallons, leaving 750 gallons.|It stays at 750 gallons while both rates equal 40 gallons per minute.|What would refill it? / Inflow must exceed demand for a time.
Where could the sewer be blocked?|Branch / A pipe that joins a larger pipe.|Downstream / In the direction wastewater normally flows.|Backup / Wastewater rising where it should drain away.|Buildings A and B report backups. C drains normally. Assume one blockage and use the arrows to follow the usual flow. No one has inspected the pipe yet.|Circle the shared section you would ask the crew to check first. Use the word downstream.|What new evidence would make you consider a different section?|Check X, downstream of A and B but before C joins. That fits two reports without assuming three separate problems.|If C also reports trouble, check the section after C joins. Different building heights can change which drains back up first.|Does the map prove a blockage? / No. A trained crew must investigate.
Why add air to this tank?|Microbes / Living things too small to see without help.|Aeration / Adding air to water to supply oxygen.|Dissolved oxygen / Oxygen gas dissolved in water.|Some microbes need oxygen to break down waste. Others live without it. A sensor reports oxygen in milligrams per liter (mg/L). A blower supplies air. The last reading surprised the operator.|Describe the change in dissolved oxygen between 8 and 10. What could it mean for the microbes?|Give two explanations for the last reading and one way a worker could tell them apart.|Oxygen fell from 5 to 2 mg/L, a drop of 3 mg/L. Less oxygen could slow microbes that need it.|The tank may have less oxygen or the sensor may be wrong. Compare with an independent measurement at the same time and location.|Would one low reading prove the blower failed? / No. Demand for oxygen may also have changed.
Which source changed more?|Aquifer / Rock or sediment that stores and transmits groundwater.|Concentration / Amount of a substance per volume of water.|Baseline / A starting measurement used for comparison.|A lake and a well in a nearby aquifer were sampled before rain and again one day later. Nitrate is reported as nitrogen in milligrams per liter (mg/L). These are fictional source samples, not finished drinking water.|Find each change from baseline. Which source changed more in the first day?|A neighbor says the well can never be affected by rain. Use the data to respond and propose a follow-up.|Lake rose by 3 mg/L. Well rose by 0.2 mg/L. The lake had the larger observed change.|A one-day comparison cannot rule out a delayed response. Sample both repeatedly over several weeks and compare with rainfall records.|Did rain cause the changes? / Timing suggests a question, not proof. Other sources and sampling variation matter.
Which step cut cloudiness most?|Turbidity / Cloudiness measured by how light scatters in water.|Percent reduction / Drop divided by the starting value, times 100.|Disinfection / Treatment to inactivate harmful microorganisms.|One batch passes through settling and filtration. Readings use nephelometric turbidity units (NTU). Compare each stage to its own starting value. The readings do not measure particle counts.|Calculate the drop in NTU and the percent reduction for each stage. Which has the larger drop in NTU? Which has the larger percent drop?|Explain why calling this “percent of germs removed” would mislead the public.|Settling drops 32 NTU, or 32/40 × 100 = 80%. Filtration drops 7.6 NTU, or 7.6/8 × 100 = 95%. Settling wins by absolute drop and filtration by percent.|Light scattering is not a germ count. Neither reading establishes disinfection performance or drinking water safety.|Why specify the starting value? / The second stage treats water that is already clearer.
Why does the hill matter?|Static pressure / Pressure when water is not moving.|Elevation / Height above a shared reference point.|Friction loss / Pressure lost to resistance as water flows.|At rest, the lower gauge reads 60 psi (pounds per square inch). The upper gauge is 50 feet higher on the same water line. Use 0.433 psi per foot of rise for fresh water. No pump or control valve lies between them.|Estimate the pressure at the upper gauge at rest. Keep two decimal places.|During steady uphill flow, the lower gauge reads 60 psi and the upper reads 33 psi. Estimate the extra loss beyond elevation. What might explain it?|The rise costs 50 × 0.433 = 21.65 psi. Static pressure at the top is 60 minus 21.65 = 38.35 psi.|The observed drop is 27 psi. Subtract 21.65 to get 5.35 psi. With equal pipe diameters, friction and fittings can account for extra loss.|Does that prove a leak? / No. Flow itself causes losses. Verify readings and conditions before drawing conclusions.
Why does sewer flow jump in rain?|Inflow / Water entering a sewer directly, such as through a connected roof drain.|Infiltration / Groundwater seeping in through defects.|Peak flow / Highest flow in the period studied.|A sanitary sewer normally carries 100 gallons per minute at this hour. Rain starts at noon and stops at 1 p.m. Assume ordinary customer use stays constant for this exercise.|Find the highest recorded flow. Subtract normal flow. Divide the difference by normal flow and multiply by 100 for percent above normal.|Explain how the fast rise and slower return might suggest different entry routes. What evidence is missing?|Highest recorded flow is 260 gallons per minute. Excess is 160 gallons per minute, or 160/100 × 100 = 160% above normal.|A rapid rise fits direct inflow. A longer tail could reflect groundwater infiltration or stored flow. Compare rainfall, groundwater levels and inspections. The table alone cannot locate an entry point.|Is the highest reading the true peak? / Flow may have been higher between readings.
Did the plant remove more waste?|BOD / Biochemical oxygen demand. A test of oxygen microbes use as they break down waste.|Load / Mass carried in a given time.|Effluent / Water leaving a treatment process.|Compare daily effluent from two days. Use flow-weighted BOD in milligrams per liter (mg/L) and daily flow in millions of liters. Multiply these numbers to get kilograms per day. One million milligrams equals one kilogram.|Calculate the BOD load leaving the plant each day. Does the lower concentration mean a lower load?|Can we say which day the plant removed more BOD? Name the additional data needed.|Monday gives 12 × 2 = 24 kg/day. Tuesday gives 9 × 4 = 36 kg/day. Lower concentration and higher flow gave a higher load.|No. Compare incoming and outgoing loads over matched periods. Get incoming concentration and flow and account for travel time through the plant.|Why report both flow and concentration? / Either value alone can hide a change in total load."""
paths=['kids-water-source','drinking-water-treatment','how-water-distribution-systems-work','how-sewer-systems-work','wastewater-treatment-basics']
hooks=['Where was the water in your bottle before it reached a tap?','If water looks clean, what can’t we tell by looking?','What makes water move from a tank to a building?','When the sink empties, where does the water go next?','What has to happen before used water can return to a river?']
actions=['Draw a lake and a well. Ask the class to point out where rain could travel.','Sketch two dots, one large and one tiny. Ask which could slip through a gap.','Draw a tank above a house. Follow a drop downhill and ask what keeps the tank supplied.','Draw two drains meeting in one pipe. Add arrows to show the direction water travels.','Sketch a tank. Ask where a heavy grain and a floating leaf would end up.']
goals=[['Locate a lake as a source of water.','Identify dirt caught by a filter.','Trace a supply pipe from a tank to a house.','Trace a drain from a tub to a sewer.','Identify solids that settle.'],['Distinguish surface water and groundwater.','Explain why a plant uses more than one treatment step.','Distinguish a shared pipe from a building connection.','Compare two kinds of drains in a town with separate sewers.','Match each type of waste to a removal step.'],['Predict which brook could affect an intake.','Compare changes in turbidity without claiming safety.','Calculate the volume left after ten minutes.','Use reports to suggest where to investigate a backup.','Interpret a sensor trend and suggest a second check.'],['Compare source changes and explain limits of sampling.','Compare absolute and relative changes in turbidity.','Separate elevation effects from losses during flow.','Interpret wet weather flow and identify uncertainty.','Compare pollutant loads and identify missing data.']]
import potrace
from PIL import Image
from reportlab.lib.utils import ImageReader
out=Path('../../assets/riverton')
def start(key):
 global c,teacher
 teacher=key
 c=Canvas(str(out/(name+('-plan' if key else '')+'.pdf')),pagesize=(612,792),invariant=True)
 c.setTitle('Grades '+grade+' | '+title+(' | Teacher plan' if key else ' | Student'));c.setAuthor('Under Pressure USA')
 header(grade,i+1,title)

def panel(file,bounds,x,y,w,vector):
 im=Image.open('art/'+file+'.png').crop(bounds)
 k=w/im.width;h=k*im.height
 if vector:
  c.saveState();c.translate(x,792-y);c.scale(k,-k)
  p=c.beginPath()
  for curve in potrace.Bitmap(im,blacklevel=.56).trace(turdsize=2,opttolerance=.22):
   p.moveTo(curve.start_point.x,curve.start_point.y)
   for s in curve:
    if s.is_corner:p.lineTo(s.c.x,s.c.y);p.lineTo(s.end_point.x,s.end_point.y)
    else:p.curveTo(s.c1.x,s.c1.y,s.c2.x,s.c2.y,s.end_point.x,s.end_point.y)
   p.close()
  c.setFillColor('black');c.drawPath(p,stroke=0,fill=1,fillMode=0);c.restoreState()
 else:c.drawImage(ImageReader(im),x,792-y-h,w,h)
 return y+h
def scene(idx,x,y,w):
 return panel(['primary','primary','secondary','secondary'][idx],[(0,0,1122,665),(0,797,1122,1402),(0,65,1254,569),(0,750,1254,1190)][idx],x,y,w,idx!=3)
def pic(x,y,w):
 k=[j for j in range(5) if j!=[2,3,3,2][g]].index(i)
 left,top=(k%2)*638,(k//2)*638
 b=(left,top,left+616,top+616)
 if g==0:b=[(0,0,624,668),(633,0,1254,668),(0,677,621,981),(630,677,1254,1254)][k]
 if g==1:b=[(0,0,625,624),(632,0,1254,624),(0,638,625,1224),(632,638,1254,1254)][k]
 return panel(['k2','g35','g68','g912'][g],b,x,y,w,g<2)
def young():
 assert para(134,case,14)<203
 if i==3:
  y=pic(95,197,422)
  tube([298,y-9,298,479,326,479,326,453,386,453,386,550],15)
  tube([94,550,518,550],31)
  path([386,528,386,550],15,'white')
  arrow(432,550,485,550);txt(214,555,'Sewer',16,'strong',black,True)
 else:pic(122,201,368)
 txt(39,621,terms[0].replace(' / ','  —  '),14,'strong',sea)
 para(663,'1   '+q1,15,'strong');para(705,'2   '+q2,15,'strong')
 foot(topics[i].upper())
def elementary():
 y=132
 for term in terms:y=para(y,term.replace(' / ','  —  '),11.5,'strong')
 y=para(y+6,case,12)
 assert y<250,(name,y)
 if i==0:
  pic(39,246,250)
  for h,s in [(351,'Lake'),(459,'Water between rocks')]:
   txt(329,h-29,s,12,'strong');path([329,h,563,h])
  path([119,351,314,351,314,340,324,340]);path([196,460,318,460])
 elif i==1:
  pic(40,245,239)
  for j,t in enumerate(['Settling','','']):
   y=250+89*j;rect(311,y,248,51,None,black,6)
   txt(435,y+30,t,14,'strong',ink,True)
   if j<2:arrow(435,y+52,435,y+81)
 elif i==2:
  y=pic(132,211,252)
  for x,t in [(184,'A'),(289,'B')]:
   tube([x,y,x,484],6);txt(x-22,y+17,t,12,'strong')
  tube([60,484,546,484],13)
  for x in [184,289]:path([x,472,x,484],6,'white')
  txt(414,423,'★   Park',14,'strong')
 else:
  pic(42,242,234)
  txt(429,265,'Slow tank',12,'strong',ink,True)
  rect(306,284,249,150,None,black,6)
  path([307,308,554,308],1.5)
  arrow(268,330,304,330)
  txt(164,494,'Bar screen',12,'strong',ink,True)
 for j,q in enumerate([q1,q2]):
  y=533+j*114;question(y,str(j+1)+'   '+q);rule(y+43);rule(y+71)
 foot(topics[i].upper())
def technical():
 y=130
 for term in terms:y=para(y,term.replace(' / ','  —  '),11,'strong')
 y=para(y+6,case,11.5)
 assert y<280,(n,y)
 pic(39,277,177)
 cap,rows={
 10:('River intake',[]),
 11:('Turbidity meter',[['Sample','Turbidity'],['Before settling','18 NTU'],['After settling','6 NTU'],['After filtration','1 NTU']]),
 12:('Stored water',[['Noon tank level','900 gallons'],['Flow entering','40 gal/min'],['Flow leaving','55 gal/min'],['Time interval','10 minutes']]),
 14:('Air supply and diffusers',[['Time','Oxygen'],['8 a.m.','5 mg/L'],['9 a.m.','5 mg/L'],['10 a.m.','2 mg/L']]),
 15:('Well screen in gravel',[['Source','Before rain','Next day'],['Lake','2 mg/L','5 mg/L'],['Well','1 mg/L','1.2 mg/L']]),
 16:('Settling basin',[['Sample','Turbidity'],['Incoming','40 NTU'],['After settling','8 NTU'],['After filtration','0.4 NTU']]),
 18:('Infiltration through a crack',[['Time','Sewer flow'],['Noon','100 gal/min'],['1 p.m.','260 gal/min'],['4 p.m.','150 gal/min']]),
 19:('Wastewater plant',[['Day','BOD','Million L/day'],['Monday','12 mg/L','2'],['Tuesday','9 mg/L','4']])
 }[n]
 txt(127,472,cap,10,'strong',sea,True)
 if n==10:
  txt(400,296,'River flow • plan view',12,'strong',ink,True)
  for x,l in [(285,'A'),(511,'B')]:
   path([x-32,321,x,362],14,'#a4d5ec');arrow(x-32,321,x,362)
   txt(x+6,326,'Brook '+l,10,'strong',ink,True)
  path([242,362,566,362],24,'#a4d5ec');arrow(251,362,554,362)
  rect(393,371,14,17,ink,None);txt(400,406,'Intake',11,'strong',ink,True)
 else:
  for j,row in enumerate(rows):
   yy=284+j*33
   rect(239,yy,334,33,pale if j==0 else None,ink,0,.6)
   for idx,v in enumerate(row):
    txt(249+idx*(334/len(row)),yy+21,v,11,'strong' if not j else 'body')
  if n==14:arrow(225,331,193,331,sea)
  if n==15:arrow(224,425,176,425,ink)
  if n==18:arrow(223,394,128,394,ink)
  if n==11:arrow(225,412,188,412,ink)
  if n==12:arrow(225,337,158,337,ink)
  if n==16:arrow(223,394,162,394,ink)
  if n==19:arrow(224,315,193,315,ink)
  para(439,{11:'Compare each step with the one before it.',12:'Check both flow rates before you decide whether the level rises or falls.',14:'Follow the air pipe from the blower to the submerged outlets.',15:'Look for the openings at the bottom of the well pipe.',16:'Look for particles settling on the tank floor.',18:'The drawing shows one possible route into the pipe.',19:'The table shows only what leaves the plant.'}[n],10,'strong',240,330)
 for j,q in enumerate([q1,q2]):
  y=500+j*117;end=question(y,str(j+1)+'   '+q)
  assert end<y+50,(name,end)
  rule(y+52);rule(y+79);rule(y+106)
 foot(topics[i].upper()+'    /    NOT TO SCALE')
def approved():
 if n==2:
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
 elif n==8:
  para(129,'Riverton has separate pipes. A sanitary sewer carries used water from buildings. A storm drain takes in rain from the street. Here, rain flows to a creek without going through the wastewater plant.',12)
  scene(1,39,183,534)
  txt(40,500,"Use both terms     /     sanitary sewer     •     storm drain",11,"strong",sea)
  question(522,'1   Draw arrows from sink and grate to their destinations. Label each.')
  for x,w,s in [(42,120,'Sink'),(440,130,'Street grate')]:
   rect(x,539,w,32,None,black,6,1.5);txt(x+w/2,560,s,12,'strong',black,True)
  for x,w,s in [(42,120,'Creek'),(364,206,'Wastewater plant')]:
   rect(x,637,w,30,None,black,6,1.5);txt(x+w/2,657,s,12,'strong',black,True)
  question(690,'2   Why should paint stay out of the street grate?')
  rule(721)
  foot('SEPARATE SEWERS')
 elif n==13:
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
 elif n==17:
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
guidance=[
 'Ask children to follow Drip’s hand to the lake and draw the rain above it.',
 'Use Bolt’s filter as a model. Real filters may use sand or membranes. Do not drink demonstration water.',
 'Run a finger down the tower pipe, across the main and up the narrow service line. The arrow shows one example of flow.',
 'Trace the pipe below the tub. The bend holds water to help keep sewer gases out of the room.',
 'Piper’s jar models settling in a large tank. Let students distinguish the bubbles from the gravel.',
 'Start at the well house. Follow the pipe to its screened end in the wet gravel.',
 'Ask what the operator is pointing to and why a filter alone cannot guarantee safe drinking water.',
 'Find A and B. Point to each building connection before students draw one to the park.',
 'Piper and Bolt are observing from the sidewalk. Keep this exercise on paper. Some cities use combined sewers.',
 'The rag is already caught. Trace its outline and draw where the grit would land in the next tank.',
 'The intake tower takes in water. Use the plan view for the locations of A and B, not the landscape illustration.',
 'The meter uses scattered light. Looking at a vial alone cannot establish that the water is safe.',
 'The cutaway shows storage. The drawing is not a volume scale. Use the two rates in the table.',
 'Trace all three building connections before picking W, X or Y. The arrows show normal flow, not the direction of a backup.',
 'Follow the blower pipe to the diffusers. Visible bubbles alone cannot establish the dissolved oxygen reading.',
 'Identify the lake and the well screen. The picture alone cannot show how quickly water travels through rock.',
 'Point to the settled particles. Ask which reading belongs at each end of this step.',
 'Use the two gauge centers as elevation references. Test 1 has no flow. Only test 2 follows the uphill arrow.',
 'The crack is one possible route. The records cannot tell us which opening let in water.',
 'The plant includes aeration and settling. Ask which data are missing from the inlet.'
]
tasks=['Read aloud. Have children draw rain and point to where it lands. Ask where the town gets water.',
 'Read aloud. Color the stones and circle trapped dirt. Ask if clear water can still have germs.',
 'Read aloud. Have children trace from tower to house and point where the pipe narrows.',
 'Read aloud. Ask children to trace the bathwater path with one finger and name the big pipe.',
 'Read aloud. Point to the water line. Ask children to circle the pieces that sank.',
 'Have partners label the two water sources and trace where the well gets its water.',
 'Fill the boxes in order. Ask which step catches bits and which treats germs.',
 'Trace the shared main. Draw the park connection. Ask which pipe serves only A.',
 'Start one arrow at the sink and one at the grate. The arrows can cross on paper. Write each pipe name near its start.',
 'Trace the rag. Draw grains in the next tank. Ask why they passed the bars.',
 'Trace each brook toward the river. Ask which path passes the intake and where to sample the other brook.',
 'Subtract each new reading from the previous one. Ask what a meter cannot tell us about germs.',
 'Compare water in and out each minute. Multiply the difference by ten. Then compare the new rates.',
 'Trace each building to the plant. Circle a possible blockage and ask what evidence could change the choice.',
 'Compare the oxygen readings. Ask how a second meter could help check the last one.',
 'Subtract each starting value from its next reading. Ask what another week of samples might show.',
 'Model a drop from 10 to 6 NTU. The drop is 4 NTU, or 4 ÷ 10 × 100 = 40%. Repeat with each stage’s own starting value.',
 'For a 10 ft rise, allow 10 × 0.433 = 4.33 psi. Have students separate the effect of height from losses during flow.',
 'A rise from 50 to 75 is 25 above normal, or 25 ÷ 50 × 100 = 50%. Ask what the three readings leave unknown.',
 'At 5 mg/L and 3 million liters per day, the load is 15 kg/day. Compare the two days. Ask what we need from the inlet.']
briefs=Path('teach.txt').read_text().splitlines()
assert len(briefs)==len(data.splitlines())==20
for n,r in enumerate(data.splitlines()):
 g,i=divmod(n,5);grade=grades[g];name=grade.lower().replace('–','-')+'-'+slugs[i]
 title,*terms,case,q1,q2,a1,a2,exit=r.split('|')
 if n==9:q1='Trace the rag on the screen. Draw the grit where it settles in the tank.'
 start(False)
 if n in [2,8,13,17]:approved()
 elif not g:young()
 elif g==1:elementary()
 else:technical()
 start(True)
 background,draw,say,ask,answer=briefs[n].split('|')
 txt(39,135,'TEACH FIRST    /    1 OF 2     •     '+topics[i].upper(),11,'strong',sea)
 y=para(160,'Use a board and marker during the first seven minutes on page 2. Keep the examples on paper. No water samples or site visits are needed.',11)
 for label,body in [('Before class',background),('Draw together',draw),('Read aloud','“'+say+'”'),('Students may ask',ask),('Try this answer',answer)]:
  y+=14
  txt(39,y,label,14,'strong',sea)
  y=para(y+21,body,12)
 assert y<692,(name,y)
 txt(39,710,'Connect to River to Tap and Back    /    Open the full journey',11,'strong',sea)
 c.linkURL('https://underpressureusa.us/assets/riverton/'+grade.lower().replace('–','-')+'-journey.pdf',(38,74,550,96))
 path([39,731,572,731])
 txt(39,751,'NEXT    /    Activity, answers and exit question',10,'strong',sea)
 c.showPage()
 header(grade,i+1,title)
 mins=[15,20,25,30][g]
 txt(39,132,str(mins)+' minutes    /    One student sheet per learner and '+('crayons' if g<2 else 'pencils'),12,'strong',sea)
 y=para(160,'Goal   '+goals[g][i],13,'strong')
 def part(h,s):
  global y
  y+=10;txt(39,y,h,12,'strong',sea);y=para(y+18,s,11.4)
 part('Start together   /   3 min',('Draw a sink and a street grate. Ask which one collects rain. Leave room for two separate paths.' if n==8 else hooks[i]+' '+actions[i]))
 part('Model   /   4 min',guidance[n])
 part('Student work   /   '+str(mins-10)+' min',tasks[n])
 part('Check both answers','1. '+a1);y=para(y+3,'2. '+a2,11.4)
 part('Adjust for your grade',['K — Point and name.   1 — Describe the picture in a sentence.   2 — Draw and label a new example.','3 — Label with help.   4 — Explain both terms to a partner.   5 — Predict what changes if one step is missing.','6 — Identify the main clue.   7 — Explain it using two terms.   8 — Suggest another explanation or test.','9 — Show each step.   10 — Check units.   11 — Identify an assumption.   12 — Defend a conclusion and name a limit.'][g])
 part('Exit question   /   3 min',exit.replace(' / ','   Sample answer: '))
 assert y<705,(n,y)
 txt(39,715,'Open the background guide   /   '+topics[i],11,'strong',sea)
 c.linkURL('https://underpressureusa.us/'+paths[i],(39,70,480,94))
 path([39,731,572,731]);txt(39,751,'UNDER PRESSURE USA     /     RIVERTON     •     Activity and answers    /    2 of 2',10,'strong',sea)
 c.showPage();c.save()
