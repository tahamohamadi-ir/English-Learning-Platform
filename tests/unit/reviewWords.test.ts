import {it,expect} from "vitest";
import {reviewWords} from "../../src/components/Assessment";
it("applies latest explicit listening judgement and ignores unreviewed ASR matches",()=>{
 const input=[{kind:"speech",stats:[{replay:[
 {word:"issue",review:"practice",reviewedAt:2},
 {word:"focus",review:"practice",reviewedAt:3},
 {word:"series",review:"practice",reviewedAt:4}
 ]}]},{kind:"speech",stats:[{replay:[
 {word:"focus",review:"clear",reviewedAt:5},
 {word:"series",review:"asr",reviewedAt:6},
 {word:"issue"},
 {word:"issue",review:"practice",reviewedAt:7}
 ]}]}];
 expect(reviewWords(input)).toEqual(["issue"]);
 expect(reviewWords(input.reverse())).toEqual(["issue"]);
});
