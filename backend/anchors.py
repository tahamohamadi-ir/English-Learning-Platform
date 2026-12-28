"""Condensed examiner observations. Labels refer to whole performances, never criteria."""
WRITING = "https://ielts.org/cdn/computer-delivered-sample-tests-academic-writing/ielts-academic-writing-example-responses-to-parts-1-and-2-with-band-scores-and-examiner-comments.pdf"
VIDEO = "https://www.youtube.com/watch?v="
VERSION = "ielts-examples-1"
CASES = {
    "report": [
        (4, "Response 2", WRITING+"#page=3", "An omitted category and sparse detail, broken progression and repetitive basic language. Spelling and grammar obscure meaning."),
        (6, "Response 1", WRITING+"#page=2", "Overview and main changes covered, supporting figures lack precision. Clear but mechanical progression, repetition and limited syntactic variety."),
    ],
    "essay": [
        (5.5, "Response 1", WRITING+"#page=4", "Position and ideas relevant but insufficiently developed, weak paragraphing in places, imprecise forms, frequent errors despite variety."),
        (7.5, "Response 2", WRITING+"#page=5", "Clear position, rejected alternative considered, logical support, varied lexis. Occasional errors and heavy sequencing do not impede understanding."),
    ],
    "speech": [
        (5, "Tina", VIDEO+"XR-W_jZ_zAg", "Maintains familiar topics with some good phrases but hesitation, repairs, repetition and limited grammatical flexibility."),
        (6, "Maxim", VIDEO+"GV9BKyDJlks", "Extended but sometimes indirect answers with hesitation and repetition. Sufficient vocabulary. Frequent omissions rarely obscure meaning."),
        (7, "Hendrik", VIDEO+"HvdcDzG56ik", "Sustained coherence with flexible links despite repetitive fillers. Effective stress and intonation with occasional loss of clarity."),
        (8, "Monika", VIDEO+"Cy-OmEB-L1w", "Fluent detailed coherent development, most complex sentences accurate despite isolated tense slips."),
    ],
}

def guidance(kind):
    return (" Compare strengths AND limitations with these official examiner profiles. "
            "These are whole-performance bands, never criterion targets or limits. "
            "Use the full scale independently per criterion. Cite only the learner's response. "
            "Keep each feedback field under 30 words. " +
            " ".join(f"Band {band}: {note}" for band, _, _, note in CASES[kind]))

def comparison(kind, score):
    return dict(version=VERSION, examples=[
        dict(band=b, name=n, url=url, note=note)
        for b,n,url,note in sorted(CASES[kind], key=lambda row: abs(row[0]-score))
    ])

