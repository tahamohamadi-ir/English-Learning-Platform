# Offline vocabulary

The packaged [lexicon](public/english-lexicon.json) and [notices](public/vocabulary-credits.txt) ship with the Vite build. Reading, the fixed exercises and FSRS scheduling work on the local server without an external model. Source downloads are only necessary to rebuild the dictionary.

## Rebuild

- Check out [Openjam at 5722cbe](https://github.com/amirj4m/openjam/tree/5722cbe373d8207b3c62a12621ab4a4b95cb9de6) into openjam. MIT. Includes machine-assisted translations and examples.
- Save [WordNet 3.1](https://wordnetcode.princeton.edu/wn3.1.dict.tar.gz) as wn31.tar.gz. SHA256 3F7D8BE8EF6ECC7167D39B10D66954EC734280B5BDCD57F7D9EAFE429D11C22A.
- Save [EnglishCue collocations](https://englishcue.app/datasets/english-collocations.json) as collocations.json. CC BY 4.0. SHA256 ACEFC6B02722563120739E9075D0F854C934662FC7E74290D55FCADB2D6770D3. The upstream dataset can change.

```sh
python -X utf8 build_words.py openjam wn31.tar.gz collocations.json
npm test
npm run build
```

The Python builder filters for Persian meanings and English examples, aligns WordNet by headword, part of speech and normalized definition, and collects nearby terms and directly linked antonyms and derivatives per sense. EnglishCue combinations are cross-indexed by component and headword. Preserve the accompanying notices when distributing the pack.

At runtime wordData.ts merges the pack with course entries, wordBank.txt, foundationWords.txt and academicPairs.txt. The academic filter uses academic-terms.txt, course lessons and the authored selection. Frequency-derived levels and editor-assigned levels are study estimates. The IELTS 7+ selection is an editorial practice set. There is no official band equivalence. Relation coverage varies, and a nearby term may require a different grammatical construction.

The daily queue borrows the new-card limit and relearning workflow from [Anki](https://docs.ankiweb.net/deck-options.html). [Py-FSRS](https://github.com/open-spaced-repetition/py-fsrs) runs on the local server. The separate one-minute retry for a failed quiz and the three-day familiarity indicator belong to this app.

## Evidence and personal cards

The second pass is an overlay in public/word-review.json keyed by the original headword. It leaves the original pack and scheduling keys unchanged. The application prioritises the Oxford 3000/5000 word and part-of-speech match, then CEFR-J or Octanove, then an estimated level. Agreement at the part-of-speech level does not validate every sense. Independent estimates that disagree are shown together.

To rebuild from the cached sources in private/lex, run the following from Academy. The OCR step uses Python with Pillow, tesserocr, PyMuPDF and the English trained data in that directory. The Oxford sample text files are the first PDF pages from the three publisher samples linked on the cards.

~~~sh
node export_words.mjs
python book_vocab.py
python word_corpus.py
python audit_words.py
npm run check
npm test
npm run build
~~~

The source locations, licence terms and credit links are in [review-credits.txt](public/review-credits.txt). The English-Persian v3.1 TSV, the two Oxford PDF lists and the Tatoeba detailed English export are cached as bilingual.tsv, list3000.pdf, list5000.pdf and tatoeba.bz2. The CEFR-J repository is under levels. Source files and OCR text stay outside dist. Preserve both credit files with the packaged data.

The [audit CSV](private/lex/audit.csv) compares 9,168 original headwords before personal overrides. A shared gloss means a normalized Persian alternative matched. It is not proof of semantic equivalence. An unmatched expression may still be correct. Reordering uses an existing sense, a common gloss from the second dictionary, part-of-speech data and an example containing the term. The 96 edited priority entries are in word_fixes.txt. OCR references cover Cambridge PDF pages 6–175 and sampled pages of Collins Reading, Speaking and Writing. They indicate occurrences only. The three official Oxford Word Skills samples are used for cross-links and original practice themes. No full Oxford Word Skills volumes were available.

Tatoeba examples are kept separate from the primary sense. The adjacent word pairs are corpus candidates supported by multiple sentences. They are not all established idioms. The 33 original practice items in bookCombinations.txt use Cambridge and Oxford themes. Test them with node coach-browser.mjs using the running local app.

Local suggestions use the installed Ollama model. Paid requests require confirmation for each term. The server sends only the term and a fixed schema and instruction, never progress data. Validation checks language, length, allowed fields, distinct examples and presence of the target term. It cannot certify meaning, CEFR or factual accuracy.

## Local validation pass

[Evidence and credit links](public/local-review-credits.txt) accompany [the release overlay](public/local-review.json). The second pass covers all 2,546 formerly estimated levels and 4,062 missing literal matches, including 1,581 in both groups. The [row-level report](private/lex/lex-review.csv) preserves these original flags. The comparison-only column is a model candidate and must not be used as an answer key.

The local ExtraTrees classifier uses corpus frequencies, length, part of speech, EFLLex observations and Cambridge list membership. A deterministic stratified split held out 1,303 known labels. Exact agreement was 55.8%, with 93.3% within one band of the reference. This test on known labels does not validate the difficulty of rare or unseen words. Only a separate lexical reference can move a word out of the estimated filter. Course editors can change priority_terms.txt to correct individual senses. The E5 similarity score measures alignment, not certainty of a correct translation. Independent lexical overlap, context, register and manual inspection matter.

The [sentence screening file](private/lex/sentences.csv) includes previous and replacement examples. CoLA can flag grammatical sentences and accept awkward ones. The syntactic check helps distinguish sentence fragments. The [phrase report](private/lex/pairs.csv) counts corpus occurrences. Automatically mined pairs must be connected in the dependency parse of the cited sentence, pass the acceptability threshold, and occur in two corpora or at least seven times in the combined counts. A rejected suggestion is not necessarily ungrammatical. Curriculum phrases are checked separately and are not held to the mined-pair cutoff.

### Reproducing the local pass

Use the cached inputs under private/lex. Files a2.pdf, b1.pdf and phrases.pdf are the three publisher lists. efl.tsv matches the [mirror checksum](https://github.com/GliteTech/research-ace-cefr/tree/main/tasks/t0010_download_efllex_lexicon/assets/dataset/efllex-2018/files) d046ce406ce1dbe23292b2d7e0a18e36c6d2f490b7e09edf3173ca8b5f019645. The other local inputs are persian.jsonl, brown.zip, reuters.zip, tatoeba.bz2, model.onnx and tokenizer.json (quantized E5), cola.onnx and cola.json (CoLA). Use Python with onnxruntime, numpy, tokenizers, scikit-learn and pymupdf. The parser runs under the app's Python 3.13 with the isolated private/lex/nlp folder for spaCy and en_core_web_sm. Both SQLite caches are model-specific. Start new caches if the models change.

~~~powershell
node export_words.mjs --audit
python lex_corpora.py
python lex_models.py
python lex_grammar.py
python second_pass.py
python -c "from second_pass import patch,infer; infer([x for w in patch.values() for x in w['examples']],'cola')"
.venv/Scripts/python.exe lex_syntax.py
python release_lex.py
npm run check
npm test
.venv/Scripts/python.exe -m pytest -q
npm run build
~~~

The export uses only the first pass, so a rebuild cannot accidentally train against its own predicted levels. User state and saved cards remain separate. The 190 reference or register-specific entries stay searchable and manually reviewable while excluded from automatic new cards, random quizzes and distractors.
