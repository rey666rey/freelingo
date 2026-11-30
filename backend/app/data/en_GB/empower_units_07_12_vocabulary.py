"""Empower Starter Units 7–12 vocabulary with local British pronunciation."""

from hashlib import sha256

from app.data._types import PartOfSpeech, VocabularyEntry, VocabularySet


def _set(
    unit: int, slug: str, topic: str, pos: PartOfSpeech, rows: str
) -> VocabularySet:
    entries = []
    for row in rows.strip().splitlines():
        word, translation, definition, example = row.strip().split(" | ")
        spoken_word = "red" if unit == 8 and slug == "past_verbs" and word == "read" else word
        clip = sha256(f"Daniel/{spoken_word}".encode()).hexdigest()[:24]
        entries.append(VocabularyEntry(
            word, pos, definition, example, translation_ru=translation,
            audio_url=f"/local-empower-unit-{unit:02}/pronunciation/{clip}.mp3",
        ))
    return VocabularySet(f"empower_a1_u{unit}_{slug}", "A1", topic, f"a1-unit-{unit}", entries)


EMPOWER_UNITS_07_12_SETS = [
    _set(7, "objects", "Things at home and at the market", "noun", """
        bag | сумка | a container you carry things in | My books are in my bag.
        chair | стул | a seat for one person | I’d like two chairs for my kitchen.
        table | стол | furniture with a flat top and legs | These cups are on the table.
        bed | кровать | furniture you sleep on | Is the bed still for sale?
        clock | часы (настенные, настольные) | a device that shows the time | That clock is fifteen pounds.
        cup | чашка | a small container for hot drinks | This cup is for your tea.
        glass | стакан, бокал | a container for drinking | How much are these glasses?
        bowl | миска | a deep, round dish | I’d like the large bowl, please.
        guitar | гитара | a musical instrument with strings | That old guitar is for sale.
        lamp | лампа, светильник | a device that gives light | I like this lamp.
        picture | картина, изображение | a drawing, painting or photograph | There’s a picture on the wall.
        plant | растение | a living thing that usually grows in soil | This plant needs water.
        plate | тарелка | a flat dish for food | Those plates are beautiful.
        football | футбольный мяч | a ball used for playing football | Greg wants a new football.
        speaker | колонка | a device that plays sound | How much is that speaker?
        suitcase | чемодан | a case for carrying clothes when travelling | That suitcase looks heavy.
        phone | телефон | a device for calls and messages | Is that phone new?
        furniture | мебель | movable things such as tables and chairs | They sell furniture for the home.
        flea market | блошиный рынок | a market selling used things | I bought an old clock at a flea market.
    """),
    _set(7, "clothes", "Clothes and accessories", "noun", """
        clothes | одежда | things people wear | These clothes are in good condition.
        blouse | блузка | a shirt usually designed for women | She often wears a white blouse.
        skirt | юбка | clothing that hangs from the waist | That’s a black skirt.
        shirt | рубашка | clothing for the upper body, often with buttons | Is this your shirt?
        jacket | куртка, пиджак | a short coat or a suit top | He wears a grey jacket.
        dress | платье | clothing with a top and a skirt in one piece | I like the red dress.
        T-shirt | футболка | a simple short-sleeved top | This is Greg’s T-shirt.
        jeans | джинсы | trousers made of denim | Those are Sara’s jeans.
        trousers | брюки | clothing with a separate part for each leg | Her trousers are dark blue.
        shoes | туфли, обувь | things you wear on your feet | She’s buying black shoes.
        hat | шляпа, головной убор | a covering for your head | He wears a hat in winter.
        coat | пальто, верхняя одежда | a warm outer piece of clothing | That coat is too big.
        glasses | очки | lenses in a frame worn to help you see | She wears glasses when she reads.
        fashion designer | модельер | someone who designs clothes | He’s a fashion designer.
    """),
    _set(7, "colours", "Colours and shades", "adjective", """
        black | чёрный | the colour of the night sky without light | He wears a black jacket.
        white | белый | the colour of fresh snow | She’s wearing a white shirt.
        grey | серый | between black and white | I like those grey trousers.
        red | красный | the colour of ripe tomatoes | That dress is red.
        yellow | жёлтый | the colour of a lemon | This yellow T-shirt is mine.
        light blue | светло-голубой | a pale shade of blue | His shirt is light blue.
        dark blue | тёмно-синий | a deep shade of blue | These jeans are dark blue.
        light green | светло-зелёный | a pale shade of green | We have light green cups.
        dark green | тёмно-зелёный | a deep shade of green | He’s wearing a dark green coat.
        light brown | светло-коричневый | a pale shade of brown | Those shoes are light brown.
        dark brown | тёмно-коричневый | a deep shade of brown | That bag is dark brown.
        light grey | светло-серый | a pale shade of grey | I want a light grey jacket.
        dark grey | тёмно-серый | a deep shade of grey | He often wears a dark grey jacket.
        colourful | яркий, разноцветный | with many bright colours | They make colourful clothes.
    """),
    _set(7, "buy", "Prices and payment", "noun", """
        price | цена | the amount you pay | What’s the price of this lamp?
        pound | фунт стерлингов | a unit of UK money | The bowl is ten pounds.
        penny | пенни | one hundredth of a pound | It costs one penny.
        euro | евро | the currency used in many European countries | It’s twenty-five euros.
        dollar | доллар | a unit of money in several countries | Each plate is five dollars.
        receipt | чек | a record that shows what you paid | Here’s your receipt.
        PIN | ПИН-код | a secret number used with a card | Enter your PIN, please.
        customer | покупатель | someone buying an item or service | The customer wants a clock.
        shop assistant | продавец-консультант | someone who helps customers in a shop | Ask the shop assistant about the price.
        advertisement | объявление, реклама | a notice offering things or services | I saw your online advertisement.
        information | информация | facts that tell you about something | Could you send me more information?
    """),
    _set(7, "shopping", "Useful shopping expressions", "phrase", """
        for sale | продаётся, на продажу | available for someone to buy | Is the lamp still for sale?
        in good condition | в хорошем состоянии | working well and without much damage | The chairs are in good condition.
        how much is it? | сколько это стоит? | asking the price of one item | I like this watch. How much is it?
        how much are they? | сколько они стоят? | asking the price of several items | I like those cups. How much are they?
        pay by card | оплатить картой | pay with a bank card | Can I pay by card?
        pay in cash | оплатить наличными | pay using notes or coins | I’ll pay in cash.
        look around | осмотреться, посмотреть ассортимент | look at what is in a place | Can I look around the shop?
        I’ll take it | я это возьму | deciding to buy an item | That’s a good price. I’ll take it.
        each | за штуку, каждый | for one item or person at a time | The cups are three pounds each.
        throw away | выбросить | get rid of something as rubbish | Don’t throw away that old shirt.
        go shopping | ходить за покупками | go out to buy things | We go shopping on Saturdays.
    """),
    _set(8, "events", "Events and stories", "noun", """
        party | вечеринка | a social event where people have fun | I was at a party last night.
        sports game | спортивный матч | a match between players or teams | They went to a sports game.
        concert | концерт | a public performance of music | There was a concert on Saturday.
        meeting | встреча, совещание | a planned event where people talk | I was at a meeting in Dublin.
        band | музыкальная группа | a group of musicians | Ava went on tour with her band.
        team | команда | a group of people playing or working together | The doctor travels with the team.
        tour | гастроли, тур | a journey to several places to perform or visit | The band was on tour last week.
        photographer | фотограф | someone who takes photographs | Cara is a photographer.
        bear | медведь | a large animal with thick fur | Andrew saw a bear in his garden.
        deer | олень, олени | an animal with long legs, often with antlers | Three deer came into the flat.
        hippo | бегемот | a large African animal that spends time in water | Ben saw a hippo on the field.
        cat | кошка | a small animal often kept as a pet | There was a cat in the garden.
        dog | собака | an animal often kept as a pet | A dog walked into the room.
        bird | птица | an animal with feathers and wings | I saw a bird at the window.
        snake | змея | a long animal with no legs | He saw a snake near the house.
        rugby field | поле для регби | a grass area used to play rugby | The hippos were on the rugby field.
    """),
    _set(8, "time", "Past time and days of the week", "phrase", """
        yesterday | вчера | the day before today | I was at home yesterday.
        last night | вчера вечером, прошлой ночью | during the night or evening before today | We watched a film last night.
        last weekend | в прошлые выходные | during the previous weekend | We went to a concert last weekend.
        last week | на прошлой неделе | during the previous week | I saw her last week.
        last month | в прошлом месяце | during the previous month | They were in Bristol last month.
        last year | в прошлом году | during the previous year | She travelled a lot last year.
        two days ago | два дня назад | two days before now | I called my parents two days ago.
        a year ago | год назад | one year before now | I moved here a year ago.
        this morning | сегодня утром | during the morning of today | I read the news this morning.
        yesterday afternoon | вчера днём | during the afternoon of the previous day | I went for a walk yesterday afternoon.
        on Monday | в понедельник | during the day named Monday | We met on Monday.
        on Tuesday | во вторник | during the day named Tuesday | They played tennis on Tuesday.
        on Wednesday | в среду | during the day named Wednesday | We were in Munich on Wednesday.
        on Thursday | в четверг | during the day named Thursday | We were in Vienna on Thursday.
        on Friday | в пятницу | during the day named Friday | I went to a café on Friday.
        on Saturday | в субботу | during the day named Saturday | The concert was on Saturday.
        on Sunday | в воскресенье | during the day named Sunday | We had lunch on Sunday.
    """),
    _set(8, "activities", "Free time and past actions", "phrase", """
        go to a party | пойти на вечеринку | visit a social event | I went to a party last night.
        go to the cinema | пойти в кино | visit a place to watch a film | We went to the cinema on Friday.
        go to a café | пойти в кафе | visit a place for a drink or snack | I went to a café yesterday.
        go shopping | ходить за покупками | go out to buy things | We went shopping in town.
        go for a walk | пойти на прогулку | walk for pleasure | We went for a walk by the river.
        have breakfast | завтракать | eat the first meal of the day | I had breakfast at nine.
        have coffee | выпить кофе | drink coffee | We had coffee together.
        have a shower | принять душ | wash under a shower | He had a shower this morning.
        watch a film | посмотреть фильм | view a film | We watched a film online.
        watch a football match | посмотреть футбольный матч | watch teams play football | They watched a football match.
        listen to music | слушать музыку | pay attention to music | I listened to music on the bus.
        listen to the radio | слушать радио | listen to a radio broadcast | She listened to the radio.
        read a book | читать книгу | look at and understand the words in a book | I read a book before bed.
        read a magazine | читать журнал | read a periodical with articles or pictures | She read a magazine on the train.
        read the newspaper | читать газету | read a publication with news | He read the newspaper at breakfast.
        play the guitar | играть на гитаре | make music with a guitar | We played the guitar last night.
        play a video game | играть в видеоигру | play a game on a screen | He played a video game after school.
        call my parents | позвонить родителям | telephone my mother and father | I called my parents after dinner.
    """),
    _set(8, "past_verbs", "Common verbs in the past", "verb", """
        went | ходил, ездил, пошёл | past form of go | We went to a café.
        saw | видел, увидел | past form of see | He saw a bear in the garden.
        had | имел, у кого-то было, поел | past form of have | I had breakfast at nine.
        heard | слышал, услышал | past form of hear | She heard a noise.
        ate | ел, съел | past form of eat | We ate pizza last night.
        came | пришёл, приехал | past form of come | They came into the room.
        read | читал, прочитал | past form of read, pronounced like red | I read the book yesterday.
        watched | смотрел, посмотрел | past form of watch | We watched a film last night.
        looked | смотрел, взглянул | past form of look | He looked out of the window.
        jumped | прыгнул | past form of jump | The deer jumped onto the sofa.
        walked | шёл, ходил пешком | past form of walk | We walked home together.
        tried | пробовал, попытался | past form of try | She tried to open the door.
        called | звонил, позвонил | past form of call | I called my parents after dinner.
    """),
    _set(8, "suggestions", "Suggestions and thanks", "phrase", """
        let’s go | давай пойдём, поедем | suggesting that people go somewhere together | Let’s go to the cinema.
        shall we …? | может, мы …? давай …? | asking whether to do something together | Shall we meet on Sunday?
        that’s a great idea | это отличная идея | accepting a suggestion enthusiastically | Let’s have coffee. — That’s a great idea.
        I’m not free | я занят(а) | saying you are unavailable | I’m sorry, I’m not free on Saturday.
        thank you for your help | спасибо за помощь | thanking someone who helped | Thank you for your help yesterday.
        see you soon | до скорого | a friendly way to say goodbye | I hope we can meet again. See you soon!
        I hope we can … | надеюсь, мы сможем … | expressing a wish about something you may do together | I hope we can go shopping again.
    """),
    _set(9, "transport", "Transport and places to stay", "noun", """
        bus | автобус | a large road vehicle carrying passengers | We went by bus.
        car | машина, автомобиль | a road vehicle for a few people | They hired a car.
        plane | самолёт | a vehicle that flies | She went by plane.
        taxi | такси | a car with a driver that you pay for | Take a taxi from the station.
        bike | велосипед | a vehicle with two wheels and pedals | She went by bike.
        tram | трамвай | an electric vehicle running on city tracks | We took a tram to the centre.
        train | поезд | a vehicle that travels along rails | They went by train.
        boat | лодка, катер | a vehicle for travelling on water | We took a boat to the island.
        ship | корабль | a large vehicle that travels on water | We travelled by ship.
        underground | метро | a railway system that runs mostly under a city | We took the underground.
        airport | аэропорт | a place where planes arrive and leave | The house is twenty minutes from the airport.
        campsite | кемпинг, место для палаток | an area where people put up tents | We stayed at a small campsite.
        tent | палатка | a shelter made of fabric | There are beds in the tent.
        holiday | отпуск, каникулы | time away from work or school | We went on holiday last summer.
        trip | поездка | a journey to a place and often back | It was a cheap trip.
        island | остров | land with water all around it | She stayed on an island in Greece.
        swimming pool | бассейн | a large area of water for swimming | There was a swimming pool in the garden.
        fireworks | фейерверк, салют | brightly coloured lights made by explosions in the sky | We watched the fireworks at midnight.
        New Year’s Eve | канун Нового года, 31 декабря | the evening of 31 December | We went to a party on New Year’s Eve.
    """),
    _set(9, "weather", "Seasons and weather conditions", "adjective", """
        sunny | солнечный | with a lot of bright sunlight | It was hot and sunny.
        cloudy | облачный | with many clouds in the sky | It was cloudy all day.
        rainy | дождливый | with a lot of rain | It’s usually rainy in autumn.
        windy | ветреный | with strong or noticeable wind | It was cold and windy.
        snowy | снежный | with snow falling or lying on the ground | New York was snowy that day.
        hot | жаркий | with a high temperature | It was hot on the island.
        warm | тёплый | comfortably hot | The weather was warm in France.
        cold | холодный | with a low temperature | It was cold outside.
    """),
    _set(9, "seasons", "The four seasons", "noun", """
        spring | весна | the season between winter and summer | Trees have flowers in spring.
        summer | лето | the warmest season | We go to the beach in summer.
        autumn | осень | the season between summer and winter | Leaves change colour in autumn.
        winter | зима | the coldest season | It often snows here in winter.
        weather | погода | the conditions outside, such as sun or rain | What was the weather like?
        rain | дождь | water that falls from clouds | There was a lot of rain.
        snow | снег | soft white ice that falls from the sky | There was snow in the park.
        wind | ветер | moving air | There was a strong wind.
        cloud | облако | a mass of tiny drops of water in the sky | There were dark clouds over the city.
    """),
    _set(9, "travel_verbs", "Travel and weather verbs", "verb", """
        drive | водить машину, ехать за рулём | control a car as it moves | I didn’t drive to work yesterday.
        fly | лететь, летать | travel by plane | Did you fly to Greece?
        camp | ночевать в палатке | stay outdoors in a tent | We camped in a family’s garden.
        rain | идти, о дожде | fall from clouds as drops of water | It rained all day.
        snow | идти, о снеге | fall from the sky as snow | It didn’t snow yesterday.
    """),
    _set(9, "journeys", "Travel, requests and sequence", "phrase", """
        go by train | ехать на поезде | travel using a train | We went by train.
        go by bus | ехать на автобусе | travel using a bus | Did you go by bus?
        go by plane | лететь на самолёте | travel using a plane | I didn’t go by plane.
        take a taxi | взять такси | travel in a taxi | We took a taxi to the hotel.
        take the underground | ехать на метро | travel on an underground railway | I took the underground to town.
        go on holiday | поехать в отпуск | travel for a holiday | Did you go on holiday in July?
        stay at a hotel | остановиться в отеле | spend one or more nights in a hotel | We didn’t stay at a hotel.
        camp in a garden | ночевать в палатке в саду | stay in a tent in a garden | They camped in a family’s garden.
        go home | идти, ехать домой | go to the place where you live | We went home after the party.
        have a great time | отлично провести время | enjoy an experience very much | We had a great time in France.
        could you help me? | не могли бы вы мне помочь? | a polite request for help | Could you help me with my bags?
        pick me up | забрать меня, заехать за мной | collect me from a place, often in a car | Could you pick me up at the station?
        sure, no problem | конечно, без проблем | a friendly way to agree to a request | Can you meet us there? — Sure, no problem.
        I’m sorry, I can’t | извините, не могу | a polite way to refuse a request | Can you call tonight? — I’m sorry, I can’t.
        first | сначала, во-первых | before the other things in a series | First, we went for a walk.
        next | затем, далее | immediately after something | Next, we visited a museum.
        after that | после этого | following the event just mentioned | After that, we had lunch.
        finally | наконец, в конце | at the end of a series of events | Finally, we took a train home.
    """),
    _set(10, "home", "Rooms, furniture and parts of a home", "noun", """
        home | дом, жилище | the place where you live | I’m going home now.
        flat | квартира | a home that is part of a building | Grace lives in a small flat.
        bedroom | спальня | a room where you sleep | There’s a lamp in the bedroom.
        living room | гостиная | a room where people relax | We’re watching TV in the living room.
        dining room | столовая | a room where people eat meals | We don’t have a dining room.
        kitchen | кухня | a room where food is prepared | I’m cooking in the kitchen.
        bathroom | ванная комната | a room with a shower or bath | The bathroom is next to the bedroom.
        garden | сад | an outside area with plants or grass | The children are playing in the garden.
        wall | стена | a vertical side of a room or building | There’s a picture on the wall.
        window | окно | an opening with glass that provides light | My room has a big window.
        floor | пол | the surface you walk on indoors | Your bag is on the floor.
        door | дверь | a movable part that closes an entrance | The door is open.
        sofa | диван | a long comfortable seat | He’s sitting on the sofa.
        lamp | лампа | a device that gives light | There’s a small lamp by the bed.
        desk | письменный стол | a table for working or studying | I’m writing at my desk.
        light | свет | what makes things visible | A lot of light comes in through the windows.
        space | место, пространство | room available to use | We don’t have much space in the flat.
    """),
    _set(10, "places", "Where you are right now", "phrase", """
        in bed | в кровати, в постели | lying or sitting in a bed | I’m still in bed.
        in the car | в машине | inside a car | I’m waiting in the car.
        in a taxi | в такси | inside a taxi | We’re in a taxi.
        in a hotel | в отеле | inside a hotel or staying there | She’s staying in a hotel.
        in a restaurant | в ресторане | inside a restaurant | They’re eating in a restaurant.
        in a café | в кафе | inside a café | I’m in a café with friends.
        at the station | на вокзале, на станции | at the place trains arrive and leave | I’m at the station.
        at the airport | в аэропорту | at the place planes arrive and leave | Are you at the airport?
        at the bus stop | на автобусной остановке | at a place for getting on a bus | Lou is at the bus stop.
        at the cinema | в кинотеатре | at a place where people watch films | You can’t talk on your phone at the cinema.
        at a party | на вечеринке | attending a party | They’re at a party.
        at home | дома | in the place where you live | I’m at home now.
        at work | на работе | at your workplace | Is she at work?
        at school | в школе | at a place where children learn | The children are at school.
        on a bus | в автобусе | travelling as a passenger on a bus | I’m on a bus to town.
        on a train | в поезде | travelling as a passenger on a train | We’re on a train to York.
        on a plane | в самолёте | travelling as a passenger on a plane | My sister is on a plane.
        on holiday | в отпуске, на каникулах | taking time off work or school | He’s on holiday this week.
        on a mountain | на горе | on the side or top of a mountain | He’s taking a photo on a mountain.
        right now | прямо сейчас | at this very moment | I’m studying right now.
        at the moment | в данный момент | at the present time | I can’t talk at the moment.
    """),
    _set(10, "travel", "Train travel and messages", "noun", """
        match | матч | a sports competition between two sides | We’re watching the match.
        message | сообщение | information sent to another person | Please leave a message.
        platform | платформа, перрон | the raised area where you get on a train | The train leaves from platform three.
        ticket | билет | something that lets you enter or travel | Do I need to buy a ticket?
        ticket office | билетная касса | a place where travel or entry tickets are sold | Ask at the ticket office.
        passenger | пассажир | a person travelling in a vehicle | The passenger is waiting for the train.
        direct train | прямой поезд | a train that takes you there without a change | Is it a direct train?
        bus stop | автобусная остановка | a place where buses pick up passengers | Meet me at the bus stop.
    """),
    _set(10, "actions", "Calls, current activities and schedules", "phrase", """
        take a photo | сделать фотографию | make a picture using a camera | She’s taking a photo of her lunch.
        send a text | отправить сообщение | send a short message on a phone | I’m sending a text to my sister.
        check emails | проверить почту | look for new electronic messages | He’s checking his emails.
        leave a message | оставить сообщение | record or write information for someone | Please leave a message after the tone.
        call you later | позвонить тебе позже | telephone you at a later time | I’ll call you later.
        cook dinner | готовить ужин | prepare the evening meal | Lou is cooking dinner.
        watch a film | смотреть фильм | view a film | We’re watching a film.
        change trains | пересесть на другой поезд | get off one train and continue on another | You change trains at Reading.
        in three minutes | через три минуты | three minutes from now | The train leaves in three minutes.
        at five o’clock | в пять часов | at the exact time five o’clock | The train leaves at five o’clock.
    """),
    _set(11, "life", "Life events", "phrase", """
        be born | родиться | begin life | She was born in a small village.
        grow up | вырасти, взрослеть | develop from a child to an adult | He grew up in New York.
        go to school | ходить в школу | attend school | I went to school in York.
        finish school | окончить школу | complete your school education | She finished school at sixteen.
        go to university | поступить в университет, учиться в университете | begin or attend university | He went to university at eighteen.
        finish university | окончить университет | complete a university course | She finished university last year.
        get a job | устроиться на работу | find and start paid work | He got a job in a factory.
        get married | пожениться, вступить в брак | become married | They got married in 1963.
        have a baby | родить ребёнка, стать родителем | become the parent of a new baby | They had a baby a year later.
        stop working | перестать работать | end a period or career of work | He stopped working at sixty-five.
        move to | переехать в | go to live in a different place | She moved to London.
        go into space | полететь в космос | travel beyond the Earth’s atmosphere | She went into space in 1963.
    """),
    _set(11, "people", "Achievements and biographies", "noun", """
        cosmonaut | космонавт, космонавтка | a person trained to travel into space | She was a Russian cosmonaut.
        space | космос | the area beyond Earth’s atmosphere | She was in space for almost three days.
        Earth | Земля | the planet we live on | She went around the Earth.
        scientist | учёный, учёная | a person who works in science | He was an American scientist.
        laboratory | лаборатория | a room or building for scientific work | He worked in a laboratory.
        video game | видеоигра | a game played on an electronic screen | He made a video game.
        parachute jumping | прыжки с парашютом | jumping from a plane with a parachute | She did parachute jumping in her free time.
        advertisement | объявление | a notice that asks people to buy or do something | Andy didn’t read the advertisement carefully.
        summer school | летняя школа | a course or school that runs during summer | Celia works at a summer school.
        achievement | достижение | something important you have succeeded in doing | Her space flight was a great achievement.
    """),
    _set(11, "years", "Reading years aloud", "numeral", """
        nineteen thirty-seven | тысяча девятьсот тридцать седьмой год | 1937 | Valentina was born in nineteen thirty-seven.
        nineteen fifty-eight | тысяча девятьсот пятьдесят восьмой год | 1958 | He made the game in nineteen fifty-eight.
        nineteen sixty-three | тысяча девятьсот шестьдесят третий год | 1963 | She went into space in nineteen sixty-three.
        two thousand and one | две тысячи первый год | 2001 | He went to school in two thousand and one.
        twenty fifteen | две тысячи пятнадцатый год | 2015 | She finished school in twenty fifteen.
        twenty twenty-one | две тысячи двадцать первый год | 2021 | He got a new job in twenty twenty-one.
    """),
    _set(11, "abilities", "Skills and actions", "verb", """
        swim | плавать | move through water using your body | She can swim very well.
        cook | готовить | prepare food using heat | Can you cook dinner?
        paint | рисовать красками, красить | use paint to make a picture or cover something | He can paint pictures.
        sing | петь | make music with your voice | Andy can sing quite well.
        dance | танцевать | move your body in time to music | He can’t dance very well.
        draw | рисовать | make a picture using a pen or pencil | I can draw a horse.
        run | бегать | move quickly on foot | She can run fast.
        teach | преподавать, учить | help someone to learn | Andy can’t teach at all.
        pull | тянуть | move something towards yourself | She can pull a heavy object.
        carry | нести | hold something while moving | Can you carry this bag?
        die | умереть | stop living | He died in 1994.
    """),
    _set(11, "skill_phrases", "Describing abilities and opinions", "phrase", """
        drive a car | водить машину | control a car as it moves | Can you drive a car?
        ride a horse | ездить верхом | sit on a horse and make it move | Andy can ride a horse very well.
        ride a bike | ездить на велосипеде | travel by bicycle | I can ride a bike.
        play the guitar | играть на гитаре | make music on a guitar | Andy can play the guitar quite well.
        play volleyball | играть в волейбол | take part in a game of volleyball | We can play volleyball on the beach.
        play cards | играть в карты | take part in a game with cards | We played cards last night.
        swim underwater | плавать под водой | swim below the water’s surface | They can swim underwater.
        very well | очень хорошо | with a high level of skill | She can sing very well.
        quite well | довольно хорошо | fairly well | I can cook quite well.
        not at all | совсем не | with no degree of ability in this context | He can’t teach at all.
        I think … | я думаю … | introducing your opinion | I think it’s a good idea.
        I agree | я согласен, согласна | saying you have the same opinion | I agree with you.
        I’m not sure | я не уверен, не уверена | saying you do not have a definite opinion | I’m not sure about that.
        I don’t think so | я так не думаю | politely disagreeing with a statement | Is this a good place for the clock? — I don’t think so.
        good idea | хорошая мысль, идея | a suggestion that someone likes | You can put it here. — Good idea.
    """),
    _set(12, "months", "Months of the year", "noun", """
        January | январь | the first month of the year | Our course starts in January.
        February | февраль | the second month of the year | We’re going to travel in February.
        March | март | the third month of the year | Her birthday is in March.
        April | апрель | the fourth month of the year | I’m going to see her in April.
        May | май | the fifth month of the year | We’re going to move in May.
        June | июнь | the sixth month of the year | The course finishes in June.
        July | июль | the seventh month of the year | The holiday is in July.
        August | август | the eighth month of the year | His birthday is in August.
        September | сентябрь | the ninth month of the year | I’m going to start school in September.
        October | октябрь | the tenth month of the year | We’re going to meet in October.
        November | ноябрь | the eleventh month of the year | My birthday is in November.
        December | декабрь | the twelfth month of the year | The party is in December.
    """),
    _set(12, "dates", "Ordinal numbers for dates", "numeral", """
        first | первый | 1st | It’s the first of May.
        second | второй | 2nd | The party is on the second of June.
        third | третий | 3rd | The course starts on the third of July.
        fourth | четвёртый | 4th | See you on the fourth of May.
        fifth | пятый | 5th | Her birthday is on the fifth of August.
        sixth | шестой | 6th | We’re going on the sixth of September.
        seventh | седьмой | 7th | It’s the seventh of October.
        eighth | восьмой | 8th | School starts on the eighth of January.
        ninth | девятый | 9th | Let’s meet on the ninth of April.
        tenth | десятый | 10th | The test is on the tenth of June.
        eleventh | одиннадцатый | 11th | It’s the eleventh of February.
        twelfth | двенадцатый | 12th | Her birthday is on the twelfth of March.
        thirteenth | тринадцатый | 13th | The party is on the thirteenth.
        fourteenth | четырнадцатый | 14th | The course ends on the fourteenth.
        fifteenth | пятнадцатый | 15th | My birthday is on the fifteenth of November.
        sixteenth | шестнадцатый | 16th | The class is on the sixteenth.
        seventeenth | семнадцатый | 17th | We’re leaving on the seventeenth.
        eighteenth | восемнадцатый | 18th | Her last day is on the eighteenth.
        nineteenth | девятнадцатый | 19th | Are you free on the nineteenth?
        twentieth | двадцатый | 20th | Her birthday is on the twentieth of March.
        twenty-first | двадцать первый | 21st | Come on the twenty-first of July.
        twenty-second | двадцать второй | 22nd | The event is on the twenty-second.
        twenty-third | двадцать третий | 23rd | It’s on the twenty-third of April.
        twenty-fourth | двадцать четвёртый | 24th | Let’s go on the twenty-fourth.
        twenty-fifth | двадцать пятый | 25th | The party is on the twenty-fifth.
        twenty-sixth | двадцать шестой | 26th | The museum opens on the twenty-sixth.
        twenty-seventh | двадцать седьмой | 27th | Are you free on the twenty-seventh?
        twenty-eighth | двадцать восьмой | 28th | The lesson is on the twenty-eighth.
        twenty-ninth | двадцать девятый | 29th | His birthday is on the twenty-ninth.
        thirtieth | тридцатый | 30th | Let’s meet on the thirtieth.
        thirty-first | тридцать первый | 31st | New Year’s Eve is on the thirty-first of December.
    """),
    _set(12, "plans", "Plans and everyday activities", "phrase", """
        this evening | сегодня вечером | during the evening of today | I’m going to cook this evening.
        tomorrow | завтра | the day after today | We’re going to meet tomorrow.
        this Wednesday | в эту среду | Wednesday of the current week | Are you free this Wednesday?
        on Friday | в пятницу | during the day named Friday | I’m going to go shopping on Friday.
        at the weekend | в выходные | on Saturday or Sunday | What are you going to do at the weekend?
        next Monday | в следующий понедельник | the Monday of the next week in this context | I’m going to see her next Monday.
        next week | на следующей неделе | during the week following this one | We’re going to visit a museum next week.
        in two weeks | через две недели | two weeks from now | The course starts in two weeks.
        this summer | этим летом | during the summer of this year | They’re going to travel this summer.
        travel abroad | поехать за границу | travel to another country | I’m not going to travel abroad this year.
        stay on a farm | пожить на ферме | spend one or more nights on a farm | Nikita is going to stay on a farm.
        go for a run | пойти на пробежку | run for exercise or pleasure | I’m going to go for a run on Sunday.
        go for a walk | пойти на прогулку | walk for exercise or pleasure | We could go for a walk.
        go shopping | пойти за покупками | go out to buy things | Marcus is going to go shopping.
        go to the beach | пойти, поехать на пляж | visit the area next to the sea | We’re going to go to the beach.
        go to a museum | пойти в музей | visit a museum | I’m going to go to a museum on Sunday.
        exercise at the gym | заниматься в спортзале | do physical activity in a gym | He exercises at the gym.
        visit a friend | навестить друга | go to see a friend | I’m going to visit a friend tomorrow.
        invite someone to a party | пригласить кого-то на вечеринку | ask someone to come to a party | I’m going to invite Sam to a party.
        make a list | составить список | write a series of items | Let’s make a list before shopping.
        make a cake | испечь торт, приготовить торт | prepare a cake | I’m going to make a cake.
        make lunch | приготовить обед | prepare food for lunch | I’m going to make lunch.
        do homework | делать домашнее задание | complete work given by your teacher | I’m going to do my homework tonight.
        do sport | заниматься спортом | take part in physical activities for sport | I do sport at the weekend.
        do yoga | заниматься йогой | practise yoga | She’s going to do yoga on Sunday.
        do the washing | заняться стиркой | wash dirty clothes or other fabrics | I’m going to do the washing later.
        paint a wall | покрасить стену | cover a wall with paint | We’re going to paint a wall in our flat.
        clean a room | убрать комнату | remove dirt or tidy up a room | He’s going to clean his room.
        use the Internet | пользоваться интернетом | go online | I use the Internet for work.
    """),
    _set(12, "invite", "Invitations and arrangements", "phrase", """
        would you like to come? | хочешь прийти? хотите прийти? | a polite way to invite someone | It’s my birthday. Would you like to come?
        are you free? | ты свободен, свободна? | asking if someone is available | Are you free on Friday?
        I’d love to come | с удовольствием приду | a warm way to accept an invitation | Thanks! I’d love to come.
        I’m busy then | я тогда занят, занята | saying you are not available at that time | Sorry, I’m busy then.
        is that OK for you? | тебе так удобно? | asking whether a suggestion works for someone | Can we meet at six? Is that OK for you?
        maybe we could … | может, мы могли бы … | a polite way to make another suggestion | Maybe we could meet tomorrow.
        see you then | до встречи, увидимся тогда | a friendly way to confirm a future meeting | Saturday at six. See you then!
        meet up | встретиться | meet someone by arrangement | Let’s meet up at the weekend.
    """),
]
