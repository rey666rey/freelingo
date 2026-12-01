"""Thematic vocabulary for Empower Starter Unit 6."""

from hashlib import sha256

from app.data._types import PartOfSpeech, VocabularyEntry, VocabularySet


def _set(
    slug: str, topic: str, rows: list[tuple[str, PartOfSpeech, str, str, str]]
) -> VocabularySet:
    return VocabularySet(
        id=f"empower_a1_u6_{slug}",
        level="A1",
        topic=topic,
        unit_ref="a1-unit-6",
        words=[
            VocabularyEntry(
                word, pos, definition, example, translation_ru=translation,
                audio_url=f"/local-empower-unit-06/pronunciation/{sha256(f'Daniel/{word}'.encode()).hexdigest()[:24]}.mp3",
            )
            for word, pos, translation, definition, example in rows
        ],
    )


EMPOWER_UNIT_06_SETS = [
    _set("jobs", "Jobs and workplaces", [
        ("job", "noun", "работа, должность, профессия", "the paid position someone has", "What’s her job?"),
        ("work", "noun", "работа, труд", "the tasks you do in your job", "I like my work."),
        ("doctor", "noun", "врач", "someone trained to treat sick people", "Luiza is a doctor."),
        ("teacher", "noun", "учитель, преподаватель", "someone whose job is to teach", "He’s an English teacher."),
        ("football player", "noun", "футболист, футболистка", "someone who plays football", "Felipe is a football player."),
        ("student", "noun", "студент, учащийся", "someone who studies at a school or university", "Fatima is a student."),
        ("receptionist", "noun", "администратор на стойке регистрации", "someone who greets visitors and answers calls", "Ask the receptionist for a key."),
        ("waiter", "noun", "официант", "a man who serves food or drinks", "The waiter brings the menu."),
        ("cinema", "noun", "кинотеатр", "a place where people watch films", "Claudia works in a cinema."),
        ("waitress", "noun", "официантка", "a woman who serves food or drinks", "She works as a waitress."),
        ("taxi driver", "noun", "водитель такси", "someone who drives a taxi", "A taxi driver takes people to different places."),
        ("factory worker", "noun", "рабочий завода, сотрудник фабрики", "someone who works in a factory", "My brother is a factory worker."),
        ("office worker", "noun", "офисный сотрудник", "someone who works in an office", "She’s an office worker in Leeds."),
        ("shop assistant", "noun", "продавец-консультант, продавец", "someone who helps customers in a shop", "The shop assistant helps me find a cup."),
        ("bank worker", "noun", "сотрудник банка", "someone who works in a bank", "He’s a bank worker."),
        ("businessman", "noun", "бизнесмен, предприниматель", "a man who works in or runs a business", "Ian is a businessman."),
        ("businesswoman", "noun", "предпринимательница, бизнесвумен", "a woman who works in or runs a business", "My aunt is a businesswoman."),
        ("IT worker", "noun", "ИТ-специалист, сотрудник ИТ", "someone who works with computer systems", "She’s an IT worker."),
        ("chef", "noun", "повар, шеф-повар", "a professional cook", "The chef works in a restaurant."),
        ("hospital", "noun", "больница", "a place where sick people are treated", "She works in a small hospital."),
        ("factory", "noun", "завод, фабрика", "a place where things are made", "The factory makes computers."),
        ("customer", "noun", "клиент, покупатель", "someone who buys a product or service", "We have customers in Europe."),
        ("team", "noun", "команда", "a group of people working or playing together", "He plays in a football team."),
        ("meeting", "noun", "встреча, совещание", "an arranged time for people to talk together", "I fly to Brazil for a meeting."),
        ("business", "noun", "бизнес, предпринимательство", "commercial work or the study of it", "She studies business."),
        ("rugby", "noun", "регби", "a team sport played with an oval ball", "The children play rugby after school."),
        ("volleyball", "noun", "волейбол", "a sport in which players hit a ball over a net", "We play volleyball after class."),
    ]),
    _set("routine", "Daily routines", [
        ("wake up", "phrase", "просыпаться", "to stop sleeping", "I wake up at seven."),
        ("get up", "phrase", "вставать с кровати", "to leave your bed after sleeping", "I get up fifteen minutes later."),
        ("go to bed", "phrase", "ложиться спать", "to get into bed to sleep", "He goes to bed at ten."),
        ("go to work", "phrase", "идти, ехать на работу", "to travel to the place where you work", "She goes to work at eight."),
        ("go to school", "phrase", "идти, ехать в школу", "to travel to school", "They go to school in the morning."),
        ("start work", "phrase", "начинать работу", "to begin working", "I start work at nine."),
        ("finish work", "phrase", "заканчивать работу", "to stop working for the day", "They finish work at six."),
        ("get home", "phrase", "добираться до дома, приходить домой", "to reach the place where you live", "I get home at half past six."),
        ("arrive home", "phrase", "прибывать домой, приходить домой", "to reach the place where you live", "She arrives home at seven."),
        ("have a shower", "phrase", "принимать душ", "to wash in a shower", "I have a shower before breakfast."),
        ("have breakfast", "phrase", "завтракать", "to eat the first meal of the day", "I have breakfast at home."),
        ("have lunch", "phrase", "обедать", "to eat a meal around midday", "We have lunch at work."),
        ("have dinner", "phrase", "ужинать", "to eat the main meal, often in the evening", "They have dinner at eight."),
        ("have coffee", "phrase", "пить кофе", "to drink coffee", "We have coffee in a café."),
        ("read the news", "phrase", "читать новости", "to read reports about recent events", "I read the news after work."),
        ("text a friend", "phrase", "написать сообщение другу", "to send a friend a text message", "I text a friend when I get home."),
        ("watch TV", "phrase", "смотреть телевизор", "to watch television programmes", "They watch TV after dinner."),
        ("do yoga", "phrase", "заниматься йогой", "to practise yoga", "She does yoga in the morning."),
        ("go out", "phrase", "выходить из дома, идти куда-нибудь", "to leave home to do something", "He goes out and takes photos."),
        ("take photos", "phrase", "фотографировать", "to use a camera to make pictures", "Paul takes photos at night."),
        ("go shopping", "phrase", "ходить за покупками", "to go somewhere to buy things", "I go shopping on Saturdays."),
        ("walk to work", "phrase", "идти на работу пешком", "to go to your workplace on foot", "I walk to work because it’s close."),
        ("make dinner", "phrase", "готовить ужин", "to prepare the evening meal", "I make dinner when I get home."),
        ("work long hours", "phrase", "работать подолгу", "to spend many hours at work", "Ian works long hours."),
    ]),
    _set("time", "Time, habits and sleep", [
        ("in the morning", "phrase", "утром", "during the first part of the day", "I have coffee in the morning."),
        ("in the afternoon", "phrase", "днём, после полудня", "during the time between midday and evening", "She studies in the afternoon."),
        ("in the evening", "phrase", "вечером", "during the later part of the day", "We watch TV in the evening."),
        ("at night", "phrase", "ночью", "during the night", "He doesn’t work at night."),
        ("at the weekend", "phrase", "на выходных", "on Saturday or Sunday", "He plays football at the weekend."),
        ("every day", "phrase", "каждый день", "on all days", "She goes to work every day."),
        ("all day", "phrase", "весь день", "for the whole day", "The taxi driver sits all day."),
        ("for eight hours", "phrase", "в течение восьми часов", "lasting eight hours", "I sleep for eight hours."),
        ("from … to …", "phrase", "с … до …", "used to show the start and end of a period", "I work from nine to five."),
        ("until", "preposition", "до, вплоть до", "up to a particular time", "She sleeps until seven."),
        ("early", "adverb", "рано", "before the usual time", "I get up early."),
        ("late", "adverb", "поздно", "after the usual time", "He gets home late."),
        ("twice", "adverb", "дважды", "two times", "She sleeps twice in one night."),
        ("sleep", "verb", "спать", "to rest with your eyes closed and your mind inactive", "I sleep for seven hours."),
        ("feel", "verb", "чувствовать себя", "to be physically or emotionally in a particular state", "I feel fine in the morning."),
        ("tired", "adjective", "уставший", "needing rest or sleep", "She feels tired after work."),
        ("fine", "adjective", "хорошо, в порядке", "well or in a good state", "I feel fine after six hours of sleep."),
    ]),
    _set("objects", "Kitchen and tableware", [
        ("bowl", "noun", "миска, пиала", "a round, deep container for food", "The soup is in a bowl."),
        ("glass", "noun", "стакан", "a container for cold drinks", "Would you like a glass of water?"),
        ("cup", "noun", "чашка", "a small container for hot drinks", "Would you like a cup of tea?"),
        ("spoon", "noun", "ложка", "a tool with a small bowl for eating or stirring", "I need a spoon for my soup."),
        ("knife", "noun", "нож", "a tool with a blade for cutting", "Can I have a knife, please?"),
        ("plate", "noun", "тарелка", "a flat dish for food", "Put the sandwich on a plate."),
        ("coffee machine", "noun", "кофемашина", "a machine that makes coffee", "The coffee machine is in the office."),
        ("biscuit", "noun", "печенье", "a small baked snack", "Would you like a biscuit?"),
        ("sandwich", "noun", "сэндвич, бутерброд", "bread with a filling", "I have a sandwich for lunch."),
        ("cake", "noun", "торт, кекс", "a sweet baked food", "Would you like a piece of cake?"),
    ]),
    _set("offers", "Offers and reasons", [
        ("would you like …?", "phrase", "хотите …? хочешь …?", "a polite way to offer something", "Would you like a cup of tea?"),
        ("yes, please", "phrase", "да, пожалуйста", "a polite way to accept an offer", "Would you like a biscuit? — Yes, please."),
        ("no, thanks", "phrase", "нет, спасибо", "a polite way to refuse an offer", "Would you like coffee? — No, thanks."),
        ("no, it’s OK, thanks", "phrase", "нет, всё в порядке, спасибо", "a friendly way to turn down an offer", "Can I help? — No, it’s OK, thanks."),
        ("I’ll come with you", "phrase", "я пойду с тобой, я поеду с тобой", "an offer to go somewhere with someone", "You’re going shopping? I’ll come with you."),
        ("I’ll help you", "phrase", "я помогу тебе", "an offer to help someone", "You need to make dinner? I’ll help you."),
        ("I can help you", "phrase", "я могу тебе помочь", "a way to offer help", "You need more plates? I can help you."),
        ("I’ll pay", "phrase", "я заплачу", "an offer to pay for something", "Put your money away. I’ll pay."),
        ("that’s great, thanks", "phrase", "отлично, спасибо", "a friendly way to accept an offer", "I’ll help you. — That’s great, thanks."),
        ("that’s very kind", "phrase", "это очень мило с вашей стороны", "a way to thank someone for an offer", "Thanks, that’s very kind."),
        ("don’t worry", "phrase", "не волнуйся, не переживай", "a way to reassure someone", "Don’t worry. I can do it."),
        ("all right", "phrase", "хорошо, ладно", "used to agree to a suggestion", "All right. Thank you for your help."),
        ("because", "conjunction", "потому что", "used before a reason", "I walk to work because the office is near my flat."),
        ("also", "adverb", "также, ещё", "used to add another fact or action", "I also have lunch there."),
    ]),
]
