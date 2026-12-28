import { FIELD_LABEL, show } from './data';
import type { Case, FieldKey, Offence, Result } from './types';

export const DRAFT_MARK = 'DRAFT — SUBJECT TO MANDATORY LEGAL VERIFICATION.';

/** Only verified fields reach the draft. Anything else becomes a visible placeholder. */
const val = (c: Case, k: FieldKey, text: string) => (c.fields[k].state === 'verified' && text ? text : `[TO BE VERIFIED: ${FIELD_LABEL[k]}]`);

export function buildDraft(c: Case, r: Result, table: Offence[]) {
  const t = r.threshold!;
  const off = c.offences.map((x) => { const o = table.find((y) => y.code === x); return o ? `${x} (${o.title})` : x; }).join(', ');
  const first = c.firstTime === 'yes';
  const need = `${t.months} months${t.extraDays ? ` and ${t.extraDays} days` : ''}`;
  const orders = c.orders.trim() ? `\n7. Court orders noted on the record: ${c.orders.trim()} [TO BE VERIFIED AGAINST THE ORDER]` : '';
  const cleared = c.review?.decision === 'cleared' ? `\n   Section 479(2) and other flagged questions: position recorded by the reviewing lawyer: ${c.review.reasons}` : '';
  const en = `${DRAFT_MARK}

IN THE ${val(c, 'court', c.court).toUpperCase()}

Case No.: ${val(c, 'caseNo', c.caseNo)}
Police station: ${val(c, 'ps', c.ps)}

IN THE MATTER OF:
State                                              ... Prosecution
versus
${val(c, 'name', c.name)}                          ... Accused (undertrial prisoner)

APPLICATION UNDER SECTION 479(3) OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023

The Superintendent, ${c.prison}, respectfully submits:

1. The above-named accused (Prisoner ID ${c.id}) is an undertrial prisoner detained in ${c.prison}.
2. The accused has been in custody in this case since ${val(c, 'custody', show(c.custody))}.
3. The accused is charged under ${val(c, 'offences', off)}. The maximum period of imprisonment recorded for the offence is ${r.maxMonths} months. According to the record, neither death nor life imprisonment is prescribed for it.
4. According to the verified record, the accused ${first ? 'has never been convicted of any offence in the past and is a first-time offender' : 'is not recorded as a first-time offender'}.
5. Number of cases recorded as pending against the accused, including this one: ${val(c, 'caseCount', String(c.caseCount ?? ''))}.${cleared}
6. Calculation under Section 479(1):
   (a) Fraction applicable: ${first ? 'one-third (first proviso)' : 'one-half'}.
   (b) Period required: ${need}.
   (c) Date on which that period was completed: ${show(t.base)}.
   (d) Delay in the proceeding caused by the accused, excluded under the Explanation: ${t.excluded} days.
   (e) Adjusted date: ${show(t.adjusted)}.${orders}

PRAYER

It is therefore prayed that this Hon'ble Court may be pleased to:
(a) take this application on record under Section 479(3);
(b) consider the release of the accused ${first ? 'on bond' : 'on bail'} under Section 479(1); and
(c) pass any other order that it considers just.

Place: ____________________
Date:  ____________________

Superintendent, ${c.prison}
Name and signature: ____________________

Verified by advocate
Name: ____________________    Enrolment No.: ____________________
Signature: ____________________

VERIFICATION
I verify that the contents of paragraphs 1 to ${orders ? 7 : 6} are true according to the records of the prison.
Verified at ____________________ on ____________________
Signature: ____________________
`;
  const hi = `प्रारूप — अनिवार्य विधिक सत्यापन के अधीन।
(ILLUSTRATIVE HINDI TEXT. NOT A CERTIFIED TRANSLATION AND NOT CHECKED BY A LAWYER.)

न्यायालय: ${val(c, 'court', c.court)}

वाद संख्या: ${val(c, 'caseNo', c.caseNo)}
थाना: ${val(c, 'ps', c.ps)}

राज्य बनाम ${val(c, 'name', c.name)} (विचाराधीन बंदी)

भारतीय नागरिक सुरक्षा संहिता, 2023 की धारा 479(3) के अंतर्गत आवेदन

अधीक्षक, ${c.prison} का सादर निवेदन है कि:

1. उपर्युक्त अभियुक्त (बंदी संख्या ${c.id}) ${c.prison} में विचाराधीन बंदी है।
2. अभियुक्त इस वाद में दिनांक ${val(c, 'custody', c.custody.split('-').reverse().join('.'))} से अभिरक्षा में है।
3. अभियुक्त पर ${val(c, 'offences', c.offences.join(', '))} के अंतर्गत आरोप है। अभिलेख के अनुसार अधिकतम कारावास ${r.maxMonths} माह है।
4. सत्यापित अभिलेख के अनुसार अभियुक्त ${first ? 'पहली बार का अपराधी है और पूर्व में कभी दोषसिद्ध नहीं हुआ है' : 'पहली बार के अपराधी के रूप में दर्ज नहीं है'}।
5. इस वाद सहित लंबित मामलों की संख्या: ${val(c, 'caseCount', String(c.caseCount ?? ''))}।
6. धारा 479(1) के अंतर्गत गणना: आवश्यक अवधि ${first ? 'एक-तिहाई' : 'आधी'}, अर्थात ${t.months} माह${t.extraDays ? ` ${t.extraDays} दिन` : ''}; अवधि पूर्ण होने की तिथि ${t.base.split('-').reverse().join('.')}; अभियुक्त के कारण हुआ विलंब ${t.excluded} दिन; समायोजित तिथि ${t.adjusted.split('-').reverse().join('.')}।

प्रार्थना

अतः प्रार्थना है कि माननीय न्यायालय धारा 479 के अंतर्गत अभियुक्त को ${first ? 'बंधपत्र' : 'जमानत'} पर रिहा करने पर विचार करने की कृपा करें।

स्थान: ____________________        दिनांक: ____________________

अधीक्षक के हस्ताक्षर: ____________________
अधिवक्ता का नाम एवं हस्ताक्षर: ____________________
`;
  return { en, hi, edited: false };
}
