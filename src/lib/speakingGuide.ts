import replies from "../../data/speakingReplies.txt?raw";
const cases = replies
  .trim()
  .split(/\r?\n/)
  .map((x) => x.split("|"));
export function spokenExample(day: number) {
  const [fact, story, lesson, change, idea, group, tradeoff] =
    cases[(day - 1) % 30];
  const stage = Math.floor((day - 1) / 30);
  const [a, b] = tradeoff.split(" or ");
  const first = fact.charAt(0).toLowerCase() + fact.slice(1);
  return [
    [
      "It's quite important in my area. " + fact,
      "Yes. I used to pay very little attention to it. Then I noticed that " +
        first,
      "A colleague mentioned it at lunch yesterday. She pointed out that " +
        first,
    ][stage],
    [
      story + " " + lesson,
      "I chose this example because it changed the way I think. " +
        story +
        " At first I was unsure what to expect, but in the end I was glad of the experience. " +
        lesson,
      story +
        " The people involved seemed surprised by how much it meant to me. If I had the chance to do it again, " +
        change,
    ][stage],
    [
      "I think there will be more support for " +
        idea +
        ". For example, " +
        first +
        " The people most likely to benefit are " +
        group +
        ", especially if the changes are affordable.",
      "The disagreement may be about priorities. Some people value " +
        a +
        ", whereas others care more about " +
        b +
        ". Age can influence those preferences, although it isn't the only factor. A local trial of " +
        idea +
        " could give both groups something concrete to discuss.",
      "I would start with a small trial of " +
        idea +
        ". We should compare the initial cost with the benefits for " +
        group +
        " over several years. If the results are encouraging, the scheme could be expanded in stages.",
    ][stage],
  ];
}
