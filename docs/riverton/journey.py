"""Run from repository root with ReportLab and DejaVu Sans."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit
for f,s in [('R',''),('B','-Bold')]:
 fm.registerFont(TTFont(f,'/usr/share/fonts/truetype/dejavu/DejaVuSans'+s+'.ttf'))
navy='#102845'
blue='#006480'
def line(t,size=12,f='R',color=navy,gap=8,x=42):
 global y
 c.setFont(f,size);c.setFillColor(color)
 for a in simpleSplit(t,f,size,570-x):
  c.drawString(x,y,a);y-=size*1.32
 y-=gap
def block(h,t):
 line(h,14,'B',blue,4);line(t,gap=14)
def page(n,title):
 global y
 if n>1:
  assert y>30,(grade,n,y)
  c.showPage()
 y=748
 line('UNDER PRESSURE USA    /    RIVERTON                         GRADES '+grade+'     •     '+str(n)+' / 3',10,'B',blue)
 c.setStrokeColor('#edb400');c.setLineWidth(3);c.line(42,731,570,731)
 y=699;line(title,24,'B',gap=14)
stages=['River intake','Drinking water plant','Pipes and tap','Sink and sewer','Wastewater plant','Back to the river']
scripts=[
"""Our town gets water from a river. A pump pulls some water into a pipe. A screen keeps big things like sticks out. Tiny germs can still get through.
At the first plant, workers help dirt sink. A filter catches smaller bits. Workers kill germs and test the water. Even clear river water can have germs.
Pumps push clean water through pipes under our street. A tall tank saves some for later. Open the tap and water comes out. Imagine washing your hands.
Soap and dirt go down the drain with the water. A different pipe called a sewer takes that used water away. Follow my finger to the second plant.
A screen catches big things. Heavy bits sink. Tiny living things help break down waste. Workers take out more bits and kill many germs.
Workers check the water before it flows back into the river. Fish live there. Would we fill our cups from the river? No. We get drinking water from a safe tap.""",
"""Rain runs over land and can carry soil to a river. Our town pumps water in through an intake, the place water enters the system. Its screen catches sticks. What can slip past?
Workers mix in chemicals that help tiny bits stick together. Bigger clumps sink. Filters catch more particles. Disinfection kills or disables germs. Workers test the water.
A pump pushes water into a big pipe called a main. A smaller service line carries water to school. A high tank can help keep water moving when many taps open.
Imagine washing mud off your hands. Dirt goes down the sink into a sanitary sewer. In this town, rain goes into a separate street drain that can lead straight to a creek.
Screens catch rags. Grit sinks. Helpful microbes, living things too small to see, break down waste. More solids settle out. This plant disinfects the water too.
Operators check the treated water against rules for sending it back to the river. A town farther downstream must still treat river water before people drink it.""",
"""Follow the river downstream. Runoff can bring soil to our intake, where pumps draw river water. A screen blocks large debris. Predict what a storm upstream might change.
Mixing helps fine particles form clumps that settle. Filters remove more. Turbidity measures cloudiness. Even low turbidity cannot prove germs are gone. Operators also disinfect and test.
Pumps and elevated tanks provide pressure. If a tank receives 40 gallons per minute and delivers 55, stored water falls by 15 gallons each minute. Why might morning demand matter?
Used sink water enters a sanitary sewer. Sloped pipes carry it downhill. Lift stations pump it uphill where needed. Our separate storm drains can carry runoff directly to streams.
Screens and settling remove solids. In the aeration tank, air supplies oxygen to microbes that break down waste. Another tank lets microbes settle. This plant disinfects the outgoing water.
The outlet pipe returns treated water to the river. Operators monitor water quality under a permit. Waste left in the river can use up oxygen as microbes break it down. Fish need that oxygen too.""",
"""An intake withdraws river water. After rain, compare upstream samples with intake readings. A rise in nitrate after a storm suggests a question. Timing alone cannot establish the source.
Coagulation helps particles stick. Gentle mixing builds larger clumps called floc. Settling and filtration reduce cloudiness. Operators verify disinfection separately because clarity cannot establish microbial safety.
Pumps add energy. Rising 50 feet costs about 21.65 pounds per square inch of pressure. Flow adds friction losses. Compare gauges at equal pipe diameters with no intervening pump.
After use, gravity sewers and lift stations convey wastewater. Direct rain entry is inflow. Groundwater leaking through defects is infiltration. A wet-weather peak alone cannot distinguish them.
Screens and settling remove solids. Aerated microbes consume organic matter. A clarifier separates microbial solids. This plant disinfects before discharge. Removed solids need separate treatment.
Effluent means outgoing water. Operators monitor permit limits at the discharge. Compare concentration and flow to estimate the mass reaching the river. Downstream drinking water systems still need their own treatment."""]
checks=[
[('Where does river water go before our tap?','To the drinking water plant. A screen alone cannot stop tiny germs.'),('Does soapy water go back into our tap pipe?','No. Point to the sewer. It takes used water to the second plant.'),('Why clean water again?','We added soap and dirt. Cleaning helps protect fish and people downstream.')],
[('Why use a filter and a disinfectant?','The filter catches particles. Disinfection controls germs that may remain.'),('Would a leaf in a street grate follow sink water?','In our example it could reach a creek. Sink water goes to the wastewater plant.'),('Why treat the river water again downstream?','More material can enter the river. Water released to the river still needs treatment before drinking.')],
[('Which muddy brook could affect our intake?','A brook joining upstream could carry sediment to it. Check flow direction first.'),('How much does storage drop in ten minutes at the stated rates?','The net decrease is 15 × 10 = 150 gallons. Total outflow is 550 gallons. Inflow replaces 400.'),('Does a low oxygen reading prove a blower failed?','No. Check the sensor and oxygen demand too. Some microbes use oxygen and some do not.')],
[('A lower gauge reads 60 pounds per square inch (psi). What should the upper gauge read at rest?','60 − 50 × 0.433 = 38.35 psi. At 33 psi during uphill flow with the same lower reading, another 5.35 psi is lost.'),('Does cutting a concentration in half always cut the daily load?','No. At twice the daily flow, half the concentration gives the same mass per day.'),('Can outlet data alone prove removal efficiency?','No. Compare matched inlet and outlet loads and account for travel time. Check permit compliance separately.')]]
for g,grade in enumerate(['K–2','3–5','6–8','9–12']):
 slug=grade.lower().replace('–','-')
 c=Canvas('assets/riverton/'+slug+'-journey.pdf',pagesize=(612,792),invariant=1)
 c.setTitle('River to tap and back • Grades '+grade+' • Under Pressure USA')
 page(1,'River to tap and back')
 line('TEACHER BRIEFING     /     '+str(15+5*g)+' MINUTES     /     BOARD AND MARKER',11,'B',blue,16)
 block('What students should be able to explain',[
 'Tell where water goes before and after washing hands. Point to the two places workers clean water.',
 'Draw the two pipe routes and explain why the town cleans water twice.',
 'Connect a change upstream to a treatment decision and explain why operators monitor the river return.',
 'Trace the system and use evidence to distinguish drinking water safety, delivery pressure and discharge quality.'][g])
 block('Two plants with different jobs','A plant here means a place where people and equipment clean water. The drinking water plant prepares river water for people to use. The wastewater plant removes pollutants after use to protect the receiving river. Water approved for discharge is not automatically safe to drink.')
 block('Why water moves','Pumps push water. Water stored high above a tap can also supply pressure by gravity. A sink drain leads into a different network. Sewers often slope downhill, with pumps where the terrain requires them.')
 block('Which town are we teaching?','Use an imaginary town on a river. Riverton’s lake and the nearby farm well on some worksheets are other ways to start the story. Local towns may use wells, septic systems, combined sewers or water reuse. Verify the local route with your utility before naming it.')
 block('Before class','Draw a river across the board with an arrow pointing right. Mark a pickup point on the left and a return farther right. Leave space below for the route on page 2. Use only drawings. Never collect or taste water for this lesson.')
 block('How to use these pages','Teach the whole trip first. Read page 2 aloud, adding one stop at a time. Use page 3 to check understanding. The five daily activities are optional follow-up lessons.')
 page(2,'Follow a drop through town')
 line('OPEN    /    2 MINUTES',11,'B',blue)
 line('“Think about the last time you washed your hands. Where was that water before it came out of the faucet? Where did it go when it left the sink?”',13,'B')
 line('Take two guesses. Draw arrows from the pickup point through each stop to the return point. Pause after stop 3 and let a student predict what comes next.')
 line('READ ALOUD    /    '+str(8+5*g)+' MINUTES',11,'B',blue)
 for i,t in enumerate(scripts[g].splitlines()):
  line(str(i+1)+'    '+stages[i],13,'B',blue,2);line(t,11.8,gap=10)
 page(3,'Can they teach it back?')
 line('DISCUSS    /    3 MINUTES      •      SAMPLE ANSWERS BELOW',11,'B',blue,14)
 for h,t in checks[g]:block(h,t)
 block('If a student draws one closed loop','Point to the space between the two river marks. Ask what else could enter there. A stream or rain runoff can mix with river water. The return pipe ends at the river. It does not connect directly to the school tap.')
 block('Exit check    /    2 minutes',[
 'Kindergarten can point. Grade 1 can name each plant. Grade 2 can explain both jobs.',
 'Grade 3 can name the stops. Grade 4 can explain the pipes. Grade 5 can predict what happens if a treatment step is skipped.',
 'Grade 6 can trace the route. Grade 7 can explain two measurements. Grade 8 can name another explanation for a change.',
 'Grade 9 can label each stage. Grade 10 can check units. Grade 11 can state an assumption. Grade 12 can propose a test of it.'][g]+' Ask everyone why water is cleaned twice. Listen for safe use before the tap and protection of the river after use.')
 block('Continue through the week','Day 1 explores sources. Day 2 covers drinking water treatment. Day 3 follows the pipes to the tap. Day 4 follows the drain. Day 5 covers wastewater treatment. After each lesson, have students point to that stop on the board.')
 for label,url in [('Open this grade’s five lessons','https://underpressureusa.us/water-career-resources#grades-'+slug),('CDC  /  How water treatment works','https://www.cdc.gov/drinking-water/about/how-water-treatment-works.html'),('EPA  /  Primer for municipal wastewater treatment systems','https://www.epa.gov/sites/production/files/2015-09/documents/primer.pdf')]:
  c.linkURL(url,(42,y-3,565,y+12));line(label,10,'B',blue,5)
 assert y>25,(grade,y)
 c.save()
