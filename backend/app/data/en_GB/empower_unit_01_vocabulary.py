"""Names from the six markers in Empower 1 Review, Countries on the map."""

from app.data._types import VocabularyEntry, VocabularySet

COUNTRIES = (
    ("United States", "США", "the United States"),
    ("Mexico", "Мексика", "Mexico"),
    ("Spain", "Испания", "Spain"),
    ("China", "Китай", "China"),
    ("Japan", "Япония", "Japan"),
    ("Brazil", "Бразилия", "Brazil"),
)

EMPOWER_UNIT_01_SETS = [
    VocabularySet(
        id="empower_a1_u1_countries",
        level="A1",
        topic="Countries on the map",
        unit_ref="a1-unit-1",
        words=[
            VocabularyEntry(
                word=name,
                pos="noun",
                definition=f"The country at number {number} on the Unit 1 map.",
                example=f"I'm from {place}.",
                translation_ru=translation,
            )
            for number, (name, translation, place) in enumerate(COUNTRIES, start=1)
        ],
    )
]
