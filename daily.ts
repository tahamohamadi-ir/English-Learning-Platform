// Each topic is revisited as a policy argument, a causal problem and a trade-off.
const themes = [
  [
    "city buses should be free at the point of use",
    "bus use has fallen despite lower fares",
    "reserving a traffic lane for buses",
    "a journey that took longer than expected",
  ],
  [
    "libraries should lend tools as well as books",
    "many teenagers rarely visit public libraries",
    "keeping libraries open late with fewer staff during the day",
    "a quiet place where you can concentrate",
  ],
  [
    "large shops should be required to donate unsold food",
    "families discard food that is still safe to eat",
    "selling surplus meals cheaply through mobile apps",
    "a meal you prepared from what was available",
  ],
  [
    "sports facilities should take priority over lawns in public parks",
    "some public parks attract few older visitors",
    "holding ticketed events in public parks",
    "an outdoor place that people of different ages enjoy",
  ],
  [
    "employees should have a legal right to work from home",
    "new staff working remotely often feel isolated",
    "allowing staff to work from any country",
    "a task you completed without direct supervision",
  ],
  [
    "preventive care should receive more funding than hospital expansion",
    "many people miss routine health checks",
    "providing health checks at work",
    "a habit that improved your daily routine",
  ],
  [
    "coastal resorts should limit the number of visitors in summer",
    "seasonal tourism leaves coastal towns short of workers",
    "charging visitors to enter popular beaches",
    "a place that changes with the seasons",
  ],
  [
    "landlords should pay for insulation in rented homes",
    "electricity use peaks at similar times in many households",
    "charging different prices for electricity at different times",
    "a change you made to save energy",
  ],
  [
    "schools should make competitive sport optional",
    "many pupils lose interest in sport as they get older",
    "letting local clubs use school facilities after lessons",
    "a game you learnt as a child",
  ],
  [
    "new homes should be built near existing railway stations",
    "young adults are staying in the family home for longer",
    "converting empty office buildings into apartments",
    "a home you remember visiting",
  ],
  [
    "online qualifications should have the same status as campus degrees",
    "many adults abandon online courses before completing them",
    "replacing large university lectures with recordings",
    "a skill you learnt using a screen",
  ],
  [
    "national museums should offer free admission",
    "local museums struggle to attract repeat visitors",
    "allowing visitors to handle replicas of historic objects",
    "an object that taught you something about the past",
  ],
  [
    "manufacturers should collect used products from customers",
    "recycling bins often contain unsuitable material",
    "a refundable deposit on drinks containers",
    "something you repaired or reused",
  ],
  [
    "local authorities should restrict private gardens during droughts",
    "treated water is lost through ageing pipes",
    "requiring rainwater tanks in new buildings",
    "a time when a household service was unavailable",
  ],
  [
    "wild animals should be protected even where this reduces farm income",
    "animals increasingly enter residential areas",
    "paying residents to monitor local wildlife",
    "an animal you saw outside a zoo",
  ],
  [
    "cities should replace roadside parking with protected cycle routes",
    "many children no longer cycle to school",
    "providing public bicycles at railway stations",
    "a route you know particularly well",
  ],
  [
    "public contracts should favour small local firms",
    "independent shops close even on busy streets",
    "restricting large chain stores in town centres",
    "a small business you would recommend",
  ],
  [
    "every child should learn an instrument at school",
    "many pupils stop practising music after their first year",
    "lending musical instruments to families for free",
    "a performance you enjoyed watching",
  ],
  [
    "companies should collect only the data needed to provide a service",
    "people often accept privacy policies without reading them",
    "requiring proof of identity to join social networks",
    "a time you decided what information to share",
  ],
  [
    "residents should choose which public artworks receive funding",
    "some public sculptures attract strong opposition",
    "turning unused buildings into community art spaces",
    "a design that caught your attention",
  ],
  [
    "foreign language lessons should start in primary school",
    "some learners understand a language but hesitate to speak it",
    "teaching science in a second language",
    "a conversation in another language",
  ],
  [
    "childcare should be publicly funded for all families",
    "parents with irregular working hours struggle to find childcare",
    "providing childcare on employers’ premises",
    "someone who taught you as a child",
  ],
  [
    "robots should take over dangerous jobs even if employment falls",
    "small factories struggle to adopt automation",
    "using robots to deliver goods in residential areas",
    "a machine that made a difficult job easier",
  ],
  [
    "cities should ban the most polluting vehicles from busy streets",
    "air pollution remains high near many schools",
    "closing roads around schools during arrival times",
    "a change in the environment near your home",
  ],
  [
    "old public buildings should be adapted to modern uses",
    "historic homes are often left empty",
    "turning historic buildings into hotels",
    "an old building worth preserving",
  ],
  [
    "governments should support small farms even when imported food costs less",
    "young people leave farming communities",
    "sharing expensive agricultural machinery between farms",
    "a place where food is grown or sold",
  ],
  [
    "space research should focus on problems on Earth",
    "young people lose interest in science during secondary school",
    "using public funds to support commercial space flights",
    "a scientific discovery you heard about",
  ],
  [
    "advertising aimed at children should be banned",
    "consumers find it hard to recognise paid recommendations online",
    "requiring influencers to display advertising labels",
    "a recommendation that affected a purchase",
  ],
  [
    "community service should be a compulsory part of secondary school",
    "volunteer organisations struggle to keep new members",
    "allowing employees paid time to volunteer",
    "a time when someone helped without being asked",
  ],
  [
    "universities should charge lower fees for courses in shortage occupations",
    "students increasingly work long hours alongside their degrees",
    "linking university repayments to future income",
    "a choice you made about your education",
  ],
];
export function dailyEssay(i: number) {
  const [claim, problem, policy] = themes[i % 30];
  return [
    "Some people argue that " +
      claim +
      ". To what extent do you agree or disagree?",
    "In many places, " +
      problem +
      ". What are the main reasons for this, and what measures could improve the situation?",
    "A proposal under discussion is " +
      policy +
      ". Do the advantages of this approach outweigh the disadvantages?",
  ][Math.floor(i / 30) % 3];
}
export function dailySpeech(i: number, topic: string) {
  const cue = themes[i % 30][3];
  return [
    [
      "How important " +
        ([
          "libraries",
          "city parks",
          "school sports",
          "online courses",
          "museum visits",
          "local businesses",
          "historical buildings",
          "university fees",
        ].includes(topic.toLowerCase())
          ? "are "
          : "is ") +
        topic +
        " where you live? Give an example.",
      "Has your experience of " + topic + " changed in recent years?",
      "When did you last hear someone discussing " +
        topic +
        "? What was their view?",
    ][Math.floor(i / 30) % 3],
    [
      "Describe " +
        cue +
        ". Explain when it was, who was involved and what made it memorable.",
      "Describe " +
        cue +
        ". Explain why you chose this example, how you felt and what you learnt.",
      "Describe " +
        cue +
        ". Explain what happened, how others reacted and what you would change today.",
    ][Math.floor(i / 30) % 3],
    [
      "How might attitudes to " +
        topic +
        " change over the next decade? Who might benefit?",
      "Why might different generations disagree about " +
        topic +
        "? How could those differences be addressed?",
      "How should public decisions about " +
        topic +
        " balance immediate costs and long-term benefits?",
    ][Math.floor(i / 30) % 3],
  ];
}
