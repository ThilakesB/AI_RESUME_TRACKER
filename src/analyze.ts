import wink from "wink-nlp";
import model from "wink-eng-lite-web-model";
import { match } from "./data";
const nlp = wink(model);
const known =
  "C++,C#,.NET,Node.js,React,TypeScript,JavaScript,Python,Java,SQL,PostgreSQL,Go,Angular,Vue,Docker,Kubernetes,AWS,Azure,GCP,Git,CI/CD,Machine learning,Data analysis,Project management,Product management,Product design,UX research,Design systems,User research,UI design,UX design,Visual design,Interaction design,User experience,User interface,Usability testing,Problem solving,Customer service,Communication,Excel,Power BI,Tableau,Google Analytics,Salesforce,HTML,CSS,Figma,Prototyping,Adobe Creative Suite";
export function extract(text: string) {
  const skills = match(known, text).found;
  const nouns = new Map<string, number>();
  nlp
    .readDoc(text)
    .tokens()
    .each((t: import("wink-nlp").ItemToken) => {
      const word = t.out();
      if (
        !["NOUN", "PROPN"].includes(t.out(nlp.its.pos)) ||
        word.length < 3 ||
        /^(team|work|year[s]?|company|experience|job|role|candidate|skills?|requirements?|responsibilities|ability|knowledge|position|qualifications?|benefits|people|opportunity|time|looking|level|degree|teams|must|need|including|preferred|plus|proficiency|understanding|day|environment|background)$/i.test(
          word,
        )
      )
        return;
      if (
        skills.some((s) =>
          s.toLowerCase().split(" ").includes(word.toLowerCase()),
        )
      )
        return;
      const k = word.toLowerCase();
      nouns.set(k, (nouns.get(k) || 0) + 1);
    });
  return [
    ...skills,
    ...Array.from(nouns)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([k]) => k),
  ].join(", ");
}
