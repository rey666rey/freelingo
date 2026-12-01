"""Thematic vocabulary for Empower Starter Unit 5."""

from hashlib import sha256

from app.data._types import PartOfSpeech, VocabularyEntry, VocabularySet


def _set(
    slug: str, topic: str, rows: list[tuple[str, PartOfSpeech, str, str, str]]
) -> VocabularySet:
    return VocabularySet(
        id=f"empower_a1_u5_{slug}",
        level="A1",
        topic=topic,
        unit_ref="a1-unit-5",
        words=[
            VocabularyEntry(
                word, pos, definition, example, translation_ru=translation,
                audio_url=f"/local-empower-unit-05/pronunciation/{sha256(f'Daniel/{word}'.encode()).hexdigest()[:24]}.mp3",
            )
            for word, pos, translation, definition, example in rows
        ],
    )


EMPOWER_UNIT_05_SETS = [
    _set("town", "Places in town", [
        ("town", "noun", "город, городок", "a place larger than a village and usually smaller than a city", "I live in a small town."),
        ("city", "noun", "город, крупный город", "a large town", "It’s a city in China."),
        ("town centre", "noun", "центр города", "the central part of a town", "There’s a museum in the town centre."),
        ("street", "noun", "улица", "a road in a town with buildings along it", "There’s a café on this street."),
        ("road", "noun", "дорога", "a way for vehicles to travel", "This road goes to the station."),
        ("shop", "noun", "магазин", "a place where you buy things", "There are a few shops near my flat."),
        ("food shop", "noun", "продуктовый магазин", "a shop that sells food", "There’s a small food shop in New Street."),
        ("bookshop", "noun", "книжный магазин", "a shop that sells books", "I work in a bookshop."),
        ("supermarket", "noun", "супермаркет", "a large shop that sells food and household goods", "Is there a supermarket near here?"),
        ("market", "noun", "рынок", "a place where people sell things at stalls", "There’s a market near my home."),
        ("café", "noun", "кафе", "a place that serves drinks and light food", "We have coffee in a café."),
        ("restaurant", "noun", "ресторан", "a place where you can buy and eat meals", "There’s a Chinese restaurant near the cinema."),
        ("school", "noun", "школа", "a place where children learn", "The bank is near the school."),
        ("bank", "noun", "банк", "a place that manages people’s money", "Is there a bank on this street?"),
        ("station", "noun", "станция, вокзал", "a place where trains or buses stop for passengers", "The café is near the station."),
        ("train station", "noun", "железнодорожный вокзал", "a place where trains stop for passengers", "The hostel is near the train station."),
        ("bus station", "noun", "автовокзал", "a place where buses start or finish their routes", "Meet me at the bus station."),
        ("petrol station", "noun", "заправка, АЗС", "a place to buy fuel for a vehicle", "There’s only one petrol station in the town."),
        ("park", "noun", "парк", "public outdoor space with paths and green areas", "There’s a small park near my flat."),
        ("swimming pool", "noun", "бассейн", "a large area of water for swimming", "Is there a swimming pool in town?"),
        ("cinema", "noun", "кинотеатр", "a place to watch films", "We go to the cinema on Saturdays."),
        ("museum", "noun", "музей", "a building that displays objects such as art or historical things", "The museum opens at ten."),
        ("hospital", "noun", "больница", "a place where sick or injured people get medical care", "There’s a hospital on this road."),
        ("beach", "noun", "пляж", "an area of sand or stones by the sea", "The hotel is near the beach."),
        ("library", "noun", "библиотека", "a place where you can read or borrow books", "There’s a library near the school."),
        ("office", "noun", "офис", "a place where people work at desks", "My flat is near my office."),
        ("flat", "noun", "квартира", "a home that is part of a larger building", "There’s a park near my flat."),
    ]),
    _set("stay", "Hotels, hostels and rooms", [
        ("hotel", "noun", "отель, гостиница", "a place where travellers pay to stay", "Is there a hotel here?"),
        ("hostel", "noun", "хостел", "low-cost accommodation, often with shared rooms or facilities", "We stay at a hostel near the station."),
        ("room", "noun", "комната, номер", "a space in a building or a place to stay in a hotel", "There’s a TV in my room."),
        ("bed", "noun", "кровать", "a piece of furniture you sleep on", "There are two beds in the room."),
        ("bath", "noun", "ванна", "a large container you wash yourself in", "There’s a bath in the room."),
        ("shower", "noun", "душ", "a device that sprays water so you can wash", "There’s a shower next to the room."),
        ("pillow", "noun", "подушка", "a soft thing you rest your head on in bed", "There’s a pillow on the bed."),
        ("blanket", "noun", "одеяло, плед", "a warm cover used on a bed", "Can I have another blanket, please?"),
        ("towel", "noun", "полотенце", "a piece of cloth used for drying yourself", "There’s a towel in the bathroom."),
        ("TV", "noun", "телевизор", "a device for watching programmes", "Is there a TV in the room?"),
        ("Wi-Fi", "noun", "вайфай, беспроводной интернет", "a wireless connection to the internet", "The hostel has free Wi-Fi."),
        ("car park", "noun", "парковка", "an area where people can park cars", "The hotel has a car park."),
        ("kitchen", "noun", "кухня", "a room where food is prepared", "The kitchen is on the ground floor."),
        ("floor", "noun", "этаж, пол", "one level of a building, or the surface you walk on", "Our room is on the second floor."),
        ("ground floor", "noun", "первый этаж, на уровне земли", "the level of a building at street level in British English", "The café is on the ground floor."),
        ("first floor", "noun", "этаж над первым, второй этаж в британской нумерации", "the level above the ground floor in British English", "Our room is on the first floor."),
        ("second floor", "noun", "этаж над вторым, третий этаж в британской нумерации", "the level above the first floor in British English", "The large rooms are on the second floor."),
        ("guest", "noun", "гость, постоялец", "someone who stays in a hotel or visits a place", "Other guests use the shower too."),
        ("receptionist", "noun", "администратор на стойке регистрации", "a person who helps visitors at a front desk", "Ask the receptionist for a key."),
        ("manager", "noun", "управляющий, менеджер", "a person in charge of a business or team", "The manager is very friendly."),
        ("price", "noun", "цена", "the amount of money you pay for something", "The price includes breakfast."),
        ("breakfast", "noun", "завтрак", "the first meal of the day", "Breakfast is free at this hotel."),
        ("key", "noun", "ключ", "a small object for opening a lock", "Here’s your room key."),
    ]),
    _set("describe", "Describing places and stays", [
        ("cheap", "adjective", "дешёвый, недорогой", "costing little money", "The hostel is cheap."),
        ("expensive", "adjective", "дорогой", "costing a lot of money", "That hotel is expensive."),
        ("free", "adjective", "свободный, доступный", "available to use or book", "Do you have a free room tonight?"),
        ("free of charge", "phrase", "бесплатный, бесплатно", "available without payment", "Breakfast is free of charge."),
        ("clean", "adjective", "чистый", "without dirt", "The rooms are small but clean."),
        ("friendly", "adjective", "дружелюбный", "kind and pleasant towards people", "The people here are friendly."),
        ("busy", "adjective", "оживлённый, многолюдный", "full of people or activity", "The town is busy in winter."),
        ("hot", "adjective", "жаркий, горячий", "at a high temperature", "It’s hot in the desert."),
        ("cold", "adjective", "холодный", "at a low temperature", "Harbin is very cold in winter."),
        ("dry", "adjective", "сухой", "with little water or rain", "The air is very dry here."),
        ("beautiful", "adjective", "красивый", "very attractive", "There’s a beautiful park near here."),
        ("interesting", "adjective", "интересный", "making you want to know more", "It’s an interesting place to visit."),
    ]),
    _set("geography", "Travel and surroundings", [
        ("desert", "noun", "пустыня", "a large, very dry area", "Timbuktu is in a desert."),
        ("sand", "noun", "песок", "very small grains of rock", "There’s sand in the streets."),
        ("snow", "noun", "снег", "soft white ice that falls from the sky", "There’s snow in winter."),
        ("ice", "noun", "лёд", "water that has frozen", "This building is made of ice."),
        ("festival", "noun", "фестиваль", "a series of public events or celebrations", "There’s an ice festival every winter."),
        ("tourist", "noun", "турист, туристка", "someone visiting a place for pleasure", "Lots of tourists visit in January."),
        ("tourist office", "noun", "туристический информационный центр", "a place where visitors can get information", "Ask at the tourist office."),
        ("population", "noun", "население", "the number of people living in a place", "The city has a large population."),
        ("hot air balloon", "noun", "воздушный шар", "a large balloon with a basket that flies using heated air", "We see the town from a hot air balloon."),
        ("summer", "noun", "лето", "the warmest season of the year", "We go to the beach in summer."),
        ("winter", "noun", "зима", "the coldest season of the year", "It’s very cold in winter."),
        ("part of town", "phrase", "район, часть города", "an area within a town", "It’s a quiet part of town."),
    ]),
    _set("location", "Locations and asking for help", [
        ("near here", "phrase", "рядом, поблизости", "close to this place", "Are there any shops near here?"),
        ("next to", "phrase", "рядом с, по соседству с", "immediately beside something", "The shower is next to the room."),
        ("in the next street", "phrase", "на соседней улице", "on a street immediately nearby", "There’s a shop in the next street."),
        ("on this street", "phrase", "на этой улице", "located along the street you are on", "Is there a bank on this street?"),
        ("just over there", "phrase", "вон там, совсем рядом", "in a nearby place you can point to", "The entrance is just over there."),
        ("excuse me", "phrase", "извините, простите", "a polite way to get someone’s attention", "Excuse me, where’s the station?"),
        ("can you help me?", "phrase", "Вы можете мне помочь?", "a polite request for help", "Excuse me, can you help me?"),
        ("thanks for your help", "phrase", "спасибо за помощь", "said to thank someone for helping you", "Great, thanks for your help."),
        ("no problem", "phrase", "без проблем, не за что", "a friendly reply to thanks or a request", "Thanks for your help. — No problem."),
        ("a few", "phrase", "несколько", "a small number of something countable", "There are a few shops in New Street."),
        ("a lot of", "phrase", "много", "a large number or amount of something", "There are a lot of cafés in the centre."),
        ("some", "pronoun", "несколько, немного", "an unspecified amount or number", "There are some shops near my flat."),
        ("any", "pronoun", "какие-нибудь, нисколько", "used especially in questions and negatives about an amount", "Are there any cafés near here?"),
    ]),
]
