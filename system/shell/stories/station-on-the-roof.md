title: The Station on the Roof
topic: weather
genre: Realistic adventure
length: long
blurb: Four students, one tiny computer board, a box of sensors and a lot of mistakes. Their homemade weather station on the school roof is supposed to be a science project. Then, on the day of the school sports meet, it notices something nobody else does.
===
# Chapter 1: The Box

The box arrived on a Monday, and nobody knew what to do with it.

It sat on the front desk of the science lab at Chamundi Hills Public School in Mysuru, a cardboard box about the size of a shoebox, covered in shipping labels. Mr. D'Souza, the physics teacher, opened it with a pair of scissors while the four members of the newly formed Sky Club leaned over to look.

Inside, packed in foam, there were small things. A circuit board no bigger than a matchbox, with a tiny metal chip in the middle and two rows of pins along its sides. A smaller board with a little silver square on it. A plastic tipping bucket, like a tiny seesaw with two cups. A small spinning thing with three cups on arms, like a toy windmill turned on its side. A plastic vane shaped like an arrow. A small solar panel. A battery. A tangle of coloured wires. And a folded sheet of instructions, in very small print.

"What is it?" asked Tanvi, who was thirteen, and who had joined Sky Club mainly because her best friend had joined.

"It's a weather station," said Mr. D'Souza. "Or it will be. When you build it."

The four of them looked at each other.

There was Tanvi, who liked drawing and wanted to be an architect. There was Faraz, who was quiet and good at maths and took everything apart at home to see how it worked, which had got him into trouble with his mother more than once. There was Nithya, who knew the names of every cloud and had a notebook full of weather observations going back two years. And there was Siddharth, who everyone called Sid, who was the youngest, twelve, and who had joined because he wanted to learn to code and the computer club was full.

"We have to build it?" said Tanvi. "Ourselves?"

"With some help," said Mr. D'Souza. "That's the point. The school won a small grant for a science project. I thought: a weather station. On the roof. Measuring the weather every minute, all day, all year. And you four are going to build it." He looked at their faces and smiled. "Don't worry. I've never built one either. We'll learn together."

# Chapter 2: The Tiny Computer

"This," said Mr. D'Souza, holding up the matchbox-sized circuit board, "is a microcontroller. A tiny computer."

"It's smaller than my eraser," said Sid.

"It's much smaller than a laptop, and much less powerful. But it's very good at one job: reading sensors, and doing simple things with what it reads, over and over, forever, using hardly any electricity. This one can also connect to Wi-Fi, so it can send its readings over the internet."

He held up the smaller board with the silver square.

"This is the sensor for temperature, humidity and air pressure. All three in one tiny chip. It's about the size of a grain of rice."

Nithya leaned closer. "Air pressure? Like a barometer?"

"Exactly like a barometer. Much smaller, much more sensitive. It can feel the difference in air pressure between the floor and the ceiling of this room."

He picked up the tipping bucket.

"Rain gauge. Rain falls into a funnel on top, runs down into one of these little cups. When the cup fills with a certain amount of water, it gets heavy and tips over, emptying itself, and the other cup swings up into place. Every time it tips, a little magnet moves past a switch, and the switch sends a click to the computer. Count the clicks, and you know how much rain fell."

He spun the three-cup thing with his finger.

"Anemometer. Measures wind speed. The faster the wind, the faster it spins. Every turn, another magnet passes another switch. Count the clicks per second, work out the speed." He tapped the arrow-shaped vane. "And this tells you which way the wind is blowing."

Faraz was already turning the anemometer over in his hands, looking at the magnet inside.

"And how do they all talk to the tiny computer?" asked Tanvi.

Mr. D'Souza held up the tangle of coloured wires.

"With these," he said. "And with code. Which Sid is going to write."

Sid went pale.

# Chapter 3: Hello, World

Sid had never written any code before.

He had watched videos. He had read a website for beginners. He knew that code was instructions for a computer, written in a special language, very precisely. He had a vague idea that it involved a lot of brackets and semicolons.

On the first Wednesday afternoon, Mr. D'Souza connected the tiny computer to a laptop with a USB cable, opened a program on the screen, and typed a few lines.

"This is the simplest program there is," he said. "It just makes the little light on the board blink. On for one second, off for one second, forever."

He pressed a button. A progress bar crawled across the bottom of the screen. Then, on the circuit board, a tiny blue light began to blink. On. Off. On. Off.

"Now you," he said, and slid the laptop over to Sid.

Sid looked at the code. It had words in it that made sense, like "on" and "off" and "wait", and numbers. And brackets and semicolons.

"Change it so the light blinks faster," said Mr. D'Souza.

Sid found the number that said one thousand. "Is that milliseconds?"

"It is."

He changed it to two hundred. He pressed the button. The progress bar crawled. And then the screen filled with red writing.

"Error," said Sid. His stomach dropped. "I broke it."

Mr. D'Souza leaned over and looked at the red writing.

"You deleted a semicolon," he said. "At the end of the line. Here. Computers are very fussy. They do exactly what you tell them, and nothing else. If you leave out one tiny mark, they get confused."

Sid put the semicolon back. He pressed the button again. The progress bar crawled.

The blue light began to blink. Fast. On, off, on, off, on, off.

Sid stared at it. Then, without meaning to, he laughed out loud.

"I did that," he said.

"You did that," said Mr. D'Souza. "Every programmer in the world started with a blinking light. And every programmer in the world has forgotten a semicolon. Thousands of times."

# Chapter 4: The First Reading

It took them three weeks to get the first real reading.

There were problems at every step. The wires for the temperature sensor were connected to the wrong pins, so the computer could not find the sensor at all. Then they were connected the right way round, but one wire was loose, so the readings came and went. Then the code had a mistake that made every temperature come out as minus two hundred and seventy-three degrees, which Faraz pointed out was absolute zero, the coldest temperature possible in the universe, and therefore probably not right for Mysuru in August.

"I don't think I'm good at this," said Sid one afternoon, after the fourth error in a row. He put his head down on the desk.

Nithya, who was sitting next to him, looked at the screen.

"You know what my grandmother says about learning to cook?" she said.

"What?"

"The first ten chapatis are always ugly. Everybody's first ten chapatis are ugly. You just have to make ten ugly chapatis before you make a round one."

Sid lifted his head.

"How many ugly chapatis have I made?"

Nithya counted the crossed-out lines in his notebook. "About thirty," she said. "So you're overdue for a round one."

That afternoon, Faraz found the problem. The code was reading the sensor before the sensor had finished warming up when it was first switched on. They added one line telling the computer to wait half a second before reading.

Sid pressed the button. The progress bar crawled. Then, at the bottom of the screen, numbers appeared.

Temperature: 26.4 degrees. Humidity: 71 percent. Pressure: 917.3 hectopascals.

"Is that right?" asked Tanvi.

Nithya was already checking the weather website on her phone. "It says twenty-six degrees in Mysuru right now. Seventy-two percent humidity."

"And the pressure?" said Faraz. "Nine hundred and seventeen seems very low. Normal is about one thousand and thirteen."

Mr. D'Souza smiled. "Normal at sea level," he said. "But we're not at sea level. Mysuru is about seven hundred and seventy metres above the sea. The higher you go, the less air there is above you pressing down, so the pressure is lower. Nine hundred and seventeen is about right for here." He looked at the numbers on the screen. "Congratulations. Your first round chapati."

# Chapter 5: Building the Box

The sensors could not just sit out on the roof in the open. Rain would soak them. The sun would cook them. Birds would sit on them.

"We need a shelter," said Mr. D'Souza. "Real weather stations have something called a Stevenson screen: a white wooden box with slatted sides, like window shutters, so air can flow through but sun and rain can't get in. It keeps the thermometer in the shade, so it measures the temperature of the air and not the heat of the sun."

Tanvi, who wanted to be an architect, designed it.

She spent a weekend drawing it in her sketchbook: a stack of white plastic plates, each one shaped like an upside-down bowl, stacked on top of each other with small gaps between them, so that air could flow in sideways but rain and sunlight could not reach the middle. A sensor would hang in the centre, protected on all sides.

"It's called a radiation shield," she explained, when she showed the others. "I read about it. Lots of homemade weather stations use them. White reflects sunlight, and the gaps let the air through."

They made it from plastic plant-pot saucers from a garden shop, painted white, held together with three long bolts and small spacers made from pieces of plastic pipe. Faraz drilled the holes. Nithya painted. Tanvi measured everything twice.

Then they built a waterproof box for the tiny computer and the battery, from a plastic food container with a sealed lid, with small holes for the wires sealed with glue. They mounted the solar panel on top, tilted toward the south, so it would catch the most sun.

And then, on a Saturday morning in September, with special permission from the principal, the four of them and Mr. D'Souza climbed the narrow staircase to the school roof, carrying everything.

# Chapter 6: The Roof

The roof was flat and hot and covered in water tanks, pigeons and old cricket balls. From up there, they could see the whole of Mysuru spread out below: the green trees and old buildings, the domes of the palace in the distance, and, rising up beyond the city, the dark green hill of Chamundi with the temple on top.

"Where should it go?" asked Tanvi.

Nithya had read about this. "Away from walls," she said. "Away from the water tanks, because the tanks get hot in the sun and would warm the air around them. Up high, on a pole, at least a metre and a half above the roof. And the anemometer and the wind vane need to be even higher, above everything, so the wind isn't blocked by anything."

They found a spot in the middle of the roof, far from the tanks and the edges. Mr. D'Souza and Faraz fixed a tall metal pole to the roof with heavy brackets. They mounted the radiation shield with the temperature sensor halfway up. The rain gauge went on a short arm to one side, with its funnel facing the open sky. The anemometer and wind vane went on top of the pole, three metres up, where the wind blew freely.

The box with the tiny computer went at the bottom, with the solar panel on top.

Sid connected the last wire. He switched it on.

On his phone, he opened the website they had set up, a simple page where the station would send its readings.

For a moment, nothing happened.

Then a line appeared.

"09:47. Temp 27.1 C. Humidity 64%. Pressure 916.8 hPa. Wind 6 km/h from WSW. Rain 0.0 mm."

Then, a minute later, another line.

Then another.

The four of them stood on the hot roof, in the middle of the pigeons and the old cricket balls, staring at Sid's phone as the numbers came in, one minute at a time.

"It's alive," said Tanvi.

# Chapter 7: Teaching It to Draw

A list of numbers, one a minute, was not very useful to look at.

"There are fourteen hundred and forty minutes in a day," said Faraz, doing the sum. "That's fourteen hundred and forty lines. Every day. Nobody can read that."

So they taught it to draw.

Sid, who had now made about sixty ugly chapatis and a growing number of round ones, learned to write a new piece of code that collected the readings and drew them as graphs on the website. A line for temperature, going up in the day and down at night. A line for humidity, which went the opposite way: down in the hot afternoon, up in the cool night. A line for pressure.

When they looked at the first full day of graphs, they saw something they had not expected.

"Look at the pressure," said Nithya. "It goes up and down. Twice a day."

It was true. The pressure line was not flat. It rose in the morning, reaching a peak at about ten o'clock. Then it fell in the afternoon, down to a low at about four o'clock. Then it rose again in the evening, to another peak at about ten at night, and fell again to another low at about four in the morning.

"Is the sensor broken?" asked Sid anxiously.

Mr. D'Souza shook his head, smiling.

"That's called the atmospheric tide," he said. "The sun heats the atmosphere every day, and the whole atmosphere of the Earth sort of breathes in and out, like a giant bell ringing. It makes the air pressure go up and down twice a day, everywhere, but it's strongest near the equator, like here. Weather scientists have known about it for over two hundred years. And your little sensor, on our school roof, is picking it up perfectly."

Nithya wrote it down in her notebook, underlined twice.

"Our station," she said, "can feel the whole atmosphere breathing."

# Chapter 8: The Rain Gauge Problem

In October, the north-east monsoon brought rain to Mysuru: heavy afternoon thunderstorms, rolling in from the east.

The rain gauge did not work.

On the first rainy afternoon, Nithya stood at the window of the science lab and watched a downpour hammer the roof. Then she checked Sid's phone. The station said zero point zero millimetres of rain.

"It's raining cats and dogs," she said, "and our gauge says it's dry."

They went up to the roof after the storm and looked. The tipping bucket was full of water, but it had not tipped. Something was stopping it.

Faraz took it apart, very carefully, on the lab bench. Inside, they found the problem: a small, dried, curled-up leaf, blown into the funnel, had jammed the seesaw.

"We need a mesh," said Tanvi. "Over the funnel. To keep out leaves."

They glued a piece of fine wire mesh over the top of the funnel, and put the gauge back.

The next storm, the gauge tipped. Click. Click. Click. The numbers on Sid's phone climbed: 2.4 millimetres, 6.8, 11.2. Nithya checked them against her old manual rain gauge, a plastic cylinder she had kept in her garden at home for two years. They matched almost exactly.

But the storm after that, the numbers went strange. The station said there had been forty-two millimetres of rain in five minutes, which would have been an incredible downpour.

"It wasn't raining that hard," said Nithya, frowning. "It was heavy, but not that heavy."

This time, it was Sid who found the problem. When the tipping bucket tipped, the switch inside sometimes bounced, clicking two or three times very fast instead of once, like a bouncing ball. The computer was counting every bounce as a separate tip.

He wrote some new code. If two clicks came less than half a second apart, the second one would be ignored. The bucket could never really tip that fast.

"It's called debouncing," said Mr. D'Souza, when Sid showed him. "Every engineer in the world has had that exact problem. You've just solved it the same way they do."

Sid went home that evening feeling about two metres tall.

# Chapter 9: Learning the Signs

By December, the station had been running for three months. Sky Club had more than a hundred thousand readings.

Every Friday afternoon, the four of them sat in the science lab and looked at the graphs together. Nithya called it reading the weather's diary.

They began to notice patterns.

They noticed that on clear, still nights, the temperature dropped fast after sunset, and the humidity shot up, sometimes to a hundred percent, which meant that in the morning there would be dew on the grass, or even mist.

They noticed that before the big afternoon thunderstorms in October, the humidity rose and the temperature rose and the air felt thick. And then, just before the rain arrived, everything changed at once: the temperature dropped by four or five degrees in a few minutes, the wind suddenly jumped from almost nothing to forty kilometres an hour from a new direction, and the pressure did something strange.

"Look at this," said Faraz, pointing at the graph from a storm in late October. "Just before the rain started. The pressure jumped up. A sudden step, about two hectopascals, in a few minutes. And then it stayed high for a while."

"Why would it go up?" asked Tanvi. "I thought pressure went down before storms."

Mr. D'Souza leaned over to look.

"It does go down when a big weather system is coming, slowly, over a day or two," he said. "But this is different. This is what happens right at the edge of a thunderstorm. Inside the storm, rain is falling and dragging cold air down with it. The cold air is heavy. It hits the ground and spreads out in front of the storm, like water poured on a floor. That's called the gust front. When it reaches you, the cold, heavy air makes the pressure jump up, the temperature drops, and the wind suddenly blows hard, out from the storm."

"So if we see the pressure jump and the temperature drop and the wind change, all at once," said Nithya slowly, "the storm is just about to hit."

"Usually within a few minutes," said Mr. D'Souza. "Yes."

Sid was already opening his laptop.

"Then let's teach the station to notice," he said.

# Chapter 10: The Alarm

It took Sid two weeks to write it. Faraz helped him with the maths. Nithya told them what to look for. Tanvi designed how it would look on the website.

The new code watched the readings every minute. It compared each new reading to the readings from ten minutes before. And if three things happened together, it raised an alarm.

If the temperature dropped by more than three degrees in ten minutes.

If the pressure jumped up by more than one and a half hectopascals in ten minutes.

And if the wind speed suddenly more than doubled.

When all three happened at once, the station would send a message to everyone in Sky Club, and to Mr. D'Souza, and put a big orange banner across the top of its website.

GUST FRONT DETECTED. STORM LIKELY WITHIN MINUTES.

They tested it on the old data from October. For every big storm, it would have sent the alarm between two and eight minutes before the heaviest rain arrived. Twice, it gave a false alarm, when a strong gust of wind happened to come along on a cool evening. They adjusted the numbers slightly, and the false alarms went away.

"It's not perfect," said Mr. D'Souza. "And it's not as good as a proper radar. A radar can see a storm coming from a hundred kilometres away. Your station only knows when the storm's cold air arrives right on top of the school. So it can only give a few minutes' warning."

"But a few minutes is something," said Nithya.

"A few minutes," said Mr. D'Souza, "is definitely something."

# Chapter 11: Sports Day

The annual sports meet was held on the last Saturday of April.

It was the biggest day of the year at Chamundi Hills Public School. The whole school was there, more than a thousand students, plus parents and grandparents and little brothers and sisters, sitting in the stands around the big sports field, under strings of coloured flags. There was a tent for the prize-giving, with a stage and a sound system. There were races, and relays, and long jump and high jump, and a tug-of-war between the teachers and the oldest students, which the teachers lost every year.

April in Mysuru was hot. The morning was bright and blue and still, and by noon, the temperature on the station was thirty-four degrees.

Nithya was not running in any races. She was sitting in the stands with Tanvi, keeping an eye on the sky, out of habit.

"Look at the hills," she said, at about two o'clock.

Over Chamundi Hill, and further away to the south and east, big white clouds were building. Tall, puffy, bright towers of cumulus, growing upward in the afternoon heat, their tops boiling and swelling.

"Pre-monsoon storms," said Tanvi. "Like last year."

"Mmm," said Nithya. She took out her phone and looked at the station. Temperature thirty-four point six. Humidity forty percent. Pressure falling slowly, as it did every afternoon. Wind almost calm.

Everything looked normal.

At half past three, the tallest tower over the hills had grown a flat top, spreading out sideways. An anvil.

At twenty to four, there was a distant rumble of thunder.

On the field, the final race of the afternoon was about to start: the senior relay, the most exciting event of the day. The whole crowd was on its feet. The principal was standing on the stage in the tent with a microphone, ready to announce the winners and start the prize-giving.

Nithya looked at her phone again. Nothing yet.

# Chapter 12: Eight Minutes

At three forty-four, Nithya's phone buzzed.

So did Tanvi's. On the other side of the stands, Faraz's phone buzzed. Down by the long jump pit, where he was helping measure, Sid's phone buzzed. And in the teachers' row, Mr. D'Souza's phone buzzed.

Nithya looked down.

GUST FRONT DETECTED. STORM LIKELY WITHIN MINUTES.

Temperature: dropped from thirty-four point one to thirty point eight in nine minutes.

Pressure: up one point nine hectopascals.

Wind: jumped from four kilometres an hour to twenty-three, from the south-east.

Nithya looked up. The sky above the school was still blue. The sun was still shining on the field. But over the hills to the south-east, the base of the storm cloud had turned dark grey, almost black, and underneath it, the air looked strange and hazy. A line of dust was rising from the road on the edge of the town.

And she could feel it. A sudden cool breeze on her face, blowing from the hills, smelling of wet earth.

She stood up.

"Tanvi," she said. "Find Mr. D'Souza."

They ran down the steps of the stands. Mr. D'Souza was already coming toward them, his phone in his hand, looking at the sky.

"I saw it," he said. "Come on."

They pushed through the crowd to the tent. The principal was on the stage, smiling, about to speak into the microphone. Mr. D'Souza climbed the steps at the side of the stage and spoke quietly into her ear, and showed her his phone.

The principal looked at the phone. Then she looked out of the tent at the darkening sky over the hills, where a flash of lightning flickered inside the cloud.

She lifted the microphone.

"Good afternoon, everyone," she said, very calmly. "I have a small change to the programme. Our school's weather station has just told us that a thunderstorm is about to arrive. I'd like everybody to move inside the main school building now, please, calmly, row by row, following your teachers. We will do the relay and the prize-giving in the hall. Thank you."

For a moment, nobody moved. People looked up at the sky, which was still mostly blue above them. Some of them laughed. A father near the front said loudly that it was only a few clouds.

Then the wind arrived.

It came across the field in a sudden, roaring gust, cold and full of dust and dry leaves. It tore the coloured flags off their strings and sent them flying. It made the walls of the tent bulge and flap like a sail. Paper cups and programmes swirled into the air. The temperature dropped as if someone had opened a giant freezer.

Nobody laughed after that.

The teachers moved fast. Row by row, class by class, students and parents hurried across the field and into the main school building, through the big doors into the corridors and the hall. Faraz and Sid helped carry chairs. Tanvi helped an old grandmother down the steps of the stands.

The last people went through the doors at three fifty-two.

At three fifty-three, the rain arrived. Not drops. A wall. It came across the field like a grey curtain, so thick that Nithya, standing at the window of the hall, could not see the far side of the field. Then the hail came: white balls of ice the size of marbles, bouncing off the grass and the empty stands and the roof of the tent, hammering on the windows of the hall so loudly that people had to shout to be heard.

The wind blew one side of the prize-giving tent right off its poles. It collapsed into a flapping heap of canvas on the field.

Lightning struck a tall tree at the edge of the school grounds, with a crack that shook the windows.

Nithya looked at her phone. The station on the roof, still working, still sending, said: rain rate, one hundred and twenty millimetres per hour. Wind gust, sixty-seven kilometres per hour.

From the alarm to the rain: nine minutes.

# Chapter 13: The Hall

The storm lasted forty minutes.

Inside the hall, more than a thousand people were crowded together, damp and windswept and talking all at once. Somebody started handing out biscuits. The little children were excited. Some of the parents were very quiet, looking out of the windows at the hail on the field and the collapsed tent.

When the hail stopped and the rain softened, the principal climbed up onto the stage in the hall with the microphone.

"Well," she said. "I think that is the first time in the history of this school that we have done the senior relay indoors." There was laughter. "And I think the reason we are all in here, dry and safe, instead of out there in that, is because of four students and their teacher, and a small box of sensors on our roof that most of us didn't even know was there." She looked around the hall. "Sky Club. Would you come up here, please?"

Tanvi, Faraz, Nithya and Sid looked at each other in horror.

Mr. D'Souza gave them a gentle push.

They climbed up onto the stage, feeling their faces turn hot, in front of a thousand people. The principal asked them to explain what had happened.

Nobody said anything for a moment. Then Nithya took the microphone.

"Our weather station measures the weather every minute," she said, her voice shaking a little. "We taught it what a storm looks like, just before it arrives. When a thunderstorm comes, cold air rushes out of it, ahead of the rain. The temperature drops, the pressure jumps up, and the wind suddenly blows. The station watches for all three at once. Today, it noticed them. About nine minutes before the rain."

She handed the microphone to Sid, who almost dropped it.

"I wrote the code," he said. "It took me about a hundred tries."

Everybody laughed. Then, from the back of the hall, someone started clapping, and then everybody was clapping, the whole hall, a thousand people, while the rain dripped from the windows and the last thunder rumbled away to the north.

# Chapter 14: The Letter

Two weeks later, a letter arrived for Sky Club.

It was from the regional office of the India Meteorological Department, in Bengaluru. Someone there had read a small article about the storm and the school weather station in the local newspaper.

The letter said that the department was interested in small, low-cost weather stations like theirs, because they could fill in gaps between the official weather stations, which were often many kilometres apart. Thunderstorms, it said, were often small and local, and could hit one part of a city while missing another. A network of school weather stations could help scientists understand them better. It invited Sky Club to share their data, and to visit the office in Bengaluru to meet the forecasters.

At the bottom, someone had added a handwritten note.

"Your gust front alarm is a very clever idea. The professionals use the same signs. Well done. Keep measuring."

Mr. D'Souza pinned the letter to the wall of the science lab, next to a printout of the graph from the afternoon of the sports meet: a temperature line diving down, a pressure line stepping up, a wind line shooting up, and a small orange marker at three forty-four that said ALARM.

Over the next year, three more schools in Mysuru built weather stations, with help from Sky Club. Sid wrote instructions for the code, with lots of comments in plain English, so that beginners could understand every line. At the top, he wrote a note.

"If you get an error, don't worry. My first thirty tries were all errors. Check the semicolons."

Tanvi designed a better radiation shield, with more plates and a smarter shape, and drew a guide so other schools could build it from plant-pot saucers. Faraz built a better rain gauge, with a bigger funnel and a stronger mesh. And Nithya started a Sky Club notebook, a real paper one, where she wrote down, every day, what the clouds looked like and what the station said, side by side.

On the first page, she copied a line she had found in a very old weather book, from more than a hundred years ago.

"The weather is a story that the sky tells every day. Our job is to write it down."

# Chapter 15: Afterword: Build Your Own

Weather stations like the one in this story can really be built by students, using small, cheap microcontroller boards and sensors for temperature, humidity, air pressure, rain and wind. Many schools around the world run their own weather stations and share their data online, and some national weather services work with volunteer observers and citizen-science networks.

The signs of an approaching thunderstorm's gust front are real: a sudden drop in temperature, a sudden jump in air pressure, often called a pressure jump or a mesohigh, and a sudden strong gust of wind blowing out from the storm. They often arrive a few minutes before the heaviest rain.

If you build a weather station, put the temperature sensor in a white, ventilated shield, in the shade, about one and a half metres above the ground, away from walls and hot surfaces. Put the rain gauge in an open place with nothing overhanging it. Put the wind sensors as high as you safely can, above nearby buildings and trees. And always ask an adult before climbing onto a roof.

Most importantly: when your code gives you an error, don't give up. Every programmer's first ten chapatis are ugly.
