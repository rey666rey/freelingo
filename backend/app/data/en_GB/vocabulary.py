"""English vocabulary sets — assembler module."""

from app.core.config import settings
from app.data._types import VocabularyEntry, VocabularySet  # noqa: F401
from app.data.en_GB.empower_unit_01_vocabulary import EMPOWER_UNIT_01_SETS
from app.data.en_GB.empower_unit_02_vocabulary import EMPOWER_UNIT_02_SETS
from app.data.en_GB.empower_unit_03_vocabulary import EMPOWER_UNIT_03_SETS
from app.data.en_GB.empower_unit_04_vocabulary import EMPOWER_UNIT_04_SETS
from app.data.en_GB.empower_unit_05_vocabulary import EMPOWER_UNIT_05_SETS
from app.data.en_GB.empower_unit_06_vocabulary import EMPOWER_UNIT_06_SETS
from app.data.en_GB.empower_units_07_12_vocabulary import EMPOWER_UNITS_07_12_SETS

VOCABULARY_SETS: list[VocabularySet] = (
    EMPOWER_UNIT_01_SETS
    + EMPOWER_UNIT_02_SETS
    + EMPOWER_UNIT_03_SETS
    + EMPOWER_UNIT_04_SETS
    + EMPOWER_UNIT_05_SETS
    + EMPOWER_UNIT_06_SETS
    + EMPOWER_UNITS_07_12_SETS
)

if not settings.EMPOWER_ONLY:
    from app.data.en_GB.vocabulary_a1 import A1_SETS
    from app.data.en_GB.vocabulary_a2 import A2_SETS
    from app.data.en_GB.vocabulary_b1 import B1_SETS
    from app.data.en_GB.vocabulary_b2 import B2_SETS
    from app.data.en_GB.vocabulary_c1 import C1_SETS
    from app.data.en_GB.vocabulary_c2 import C2_SETS

    VOCABULARY_SETS = (
        A1_SETS + EMPOWER_UNIT_02_SETS + EMPOWER_UNIT_03_SETS + EMPOWER_UNIT_04_SETS
        + EMPOWER_UNIT_05_SETS + EMPOWER_UNIT_06_SETS + EMPOWER_UNITS_07_12_SETS
        + A2_SETS + B1_SETS + B2_SETS + C1_SETS + C2_SETS
    )
