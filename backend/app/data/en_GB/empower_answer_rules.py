AFFIRMATIVE_SHORT_ANSWER = {
    "name": "В коротком ответе «да» нужна полная форма",
    "text": "В конце короткого ответа с Yes употребляем полную форму be. "
    "Сокращение возможно, если после него есть продолжение.",
    "example": "Yes, they are. → Yes, they’re Spanish.\nYes, he is. → Yes, he’s British.",
}

UK_ARTICLE = {
    "name": "Почему the UK, но Italy без артикля?",
    "text": "UK — сокращение от the United Kingdom (Соединённое Королевство). "
    "Когда в названии страны есть слово, обозначающее тип государства, например "
    "kingdom (королевство) или states (штаты), обычно ставим the. "
    "При сокращении артикль сохраняется. Большинство простых названий стран "
    "употребляем без артикля. После from нужно название места, а British — национальность.",
    "example": "They’re from the UK. → They’re British.\nThey’re from Italy. → They’re Italian.",
}

UNIT_1B_GRAMMAR = {
    "title": "Полная форма и сокращение",
    "rules": [
        {
            "name": "В утверждении подходят обе формы",
            "text": "С he и she ставим is, с they — are. В разговоре часто используют сокращения.",
            "example": "He is Italian. → He’s Italian.\nShe is Chinese. → She’s Chinese.\n"
            "They are Spanish. → They’re Spanish.",
        },
        {
            "name": "В вопросе ставим is или are перед подлежащим",
            "text": "Если вопрос начинается с where, поставьте is или are сразу после него.",
            "example": "Is she Chinese?\nAre they Mexican?\nWhere are they from?",
        },
        AFFIRMATIVE_SHORT_ANSWER,
        {
            "name": "В коротком ответе «нет» сокращение возможно",
            "text": "После No можно оставить полную форму или сократить отрицание. "
            "В обычном отрицании также возможны формы he’s not и they’re not.",
            "example": "No, they are not. → No, they aren’t.\nNo, he is not. → No, he isn’t.",
        },
        {
            "name": "Страна и национальность",
            "text": "Перед названием страны ставим from. Перед национальностью достаточно be.",
            "example": "She’s from China.\nShe’s Chinese.",
        },
    ],
}

GREETING_REPLY = {
    "name": "Как сказать, что у вас всё хорошо",
    "text": "I’m fine передаёт «у меня всё хорошо». I’m OK и Not bad тоже могут "
    "звучать положительно. Среди этих вариантов I’m fine — самый прямой ответ.",
    "example": "How are you? — I’m fine, thanks.",
}


def empower_answer_rule(question: str, correct_answer: str) -> dict[str, str] | None:
    prompt = question.strip().casefold()
    answer = correct_answer.strip().rstrip(".").casefold()
    if " the uk " in f" {answer} " or (answer == "the" and "___ uk" in prompt):
        return UK_ARTICLE
    if prompt.endswith("? yes, ___.") and answer in {
        "i am", "you are", "he is", "she is", "it is", "we are", "they are"
    }:
        return AFFIRMATIVE_SHORT_ANSWER
    if prompt == "which reply means you feel good?" and answer == "i’m fine, thanks":
        return GREETING_REPLY
    return None
