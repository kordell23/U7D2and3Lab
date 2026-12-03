// LAB CONTENT — Early Statehood, Days 2–3.
// To make a new lab: copy this file, change the id/title/rooms, add a <script> tag for it
// in index.html and host.html. Question types: mc, multi, text, order, match, highlight, map, response (exit only).
window.LABS = window.LABS || {};
window.LABS["road-to-rio-grande"] = {
  id: "road-to-rio-grande",
  title: "The Road to the Rio Grande",
  subtitle: "Early Statehood · The U.S.-Mexican War & the Compromise of 1850",
  rooms: [
    {
      kicker: "Room I",
      title: "The Border Dispute",
      reading: [
        "In 1845, the United States annexed Texas, and Texas became the 28th state. Many Americans believed in Manifest Destiny, the idea that the United States was meant to stretch from the Atlantic Ocean to the Pacific Ocean.",
        "But Texas and Mexico still disagreed about where Texas ended. The United States claimed the border was the Rio Grande. Mexico insisted the border was the Nueces River, which sits farther north. The land between the two rivers became disputed territory, meaning both sides claimed it.",
        "Mexico had another worry. Mexican leaders feared the United States would not stop at Texas and would try to take Mexico's lands in the west, including California.",
      ],
      map: "border",
      questions: [
        { id: "r1q1", type: "highlight", hint: "Look in the second paragraph. Find the sentence that names the Nueces River.", prompt: "Annotate it: tap the sentence that tells which river Mexico said was the border.", find: ["Mexico insisted the border was the Nueces River"], tag: "Mexico's claim" },
        { id: "r1q2", type: "map", hint: "Find the two rivers on the map. The land both sides wanted sits between them.", prompt: "Use the map. Tap the area that BOTH the United States and Mexico claimed.", answer: "disputed" },
        { id: "r1q3", type: "mc", hint: "Reread the first paragraph. Look for the idea about stretching from ocean to ocean.", prompt: "Which idea made many Americans want land all the way to the Pacific Ocean?", options: ["Manifest Destiny", "Popular sovereignty", "Free enterprise", "The Fugitive Slave Act"], answer: 0 },
      ],
    },
    {
      kicker: "Room II",
      title: "The Spark",
      reading: [
        "In 1846, President James K. Polk sent U.S. troops under General Zachary Taylor into the disputed land, all the way to the Rio Grande. Mexico sent its own troops to the area.",
        "In April 1846, Mexican forces attacked a group of American soldiers north of the Rio Grande, near present-day Brownsville. Several American soldiers were killed. Polk quickly asked Congress to declare war.",
        { quote: "Mexico has passed the boundary of the United States, has invaded our territory and shed American blood upon the American soil.", cite: "President James K. Polk, War Message to Congress, May 11, 1846" },
        "Congress declared war on Mexico in May 1846. Mexico saw things differently. To Mexico, American troops were the invaders, because they had marched into land that Mexico said was its own.",
      ],
      questions: [
        { id: "r2q1", type: "highlight", hint: "Find the sentence that tells what happened in April 1846.", prompt: "Annotate it: tap the sentence that describes the event that started the war.", find: ["Mexican forces attacked a group of American soldiers"], tag: "The spark" },
        { id: "r2q2", type: "text", hint: "His name is in the very first sentence of the reading.", prompt: "Who was president of the United States when the war started? (last name is fine)", accept: ["polk", "james polk", "james k polk", "president polk", "james k. polk", "james knox polk"], placeholder: "Type your answer" },
        { id: "r2q3", type: "mc", hint: "Think back to Room I. Which river did Mexico say was the border?", prompt: "Polk called the land where the fighting happened “American soil.” Why would Mexico disagree?", options: ["Mexico said the border was the Nueces River, so that land belonged to Mexico.", "The fighting actually happened in California.", "Mexico did not have an army near Texas.", "Polk was talking about a different war."], answer: 0 },
      ],
    },
    {
      kicker: "Room III",
      title: "The War",
      reading: [
        "The war began in 1846. Texans played a big part in the fighting. Jack Coffee Hays led Texas Rangers who scouted for the U.S. Army. In September 1846, Hays and his Rangers fought in the Battle of Monterrey. The Rangers were known as tough, fast riders.",
        "The U.S. Army had better weapons, more supplies, and stronger leadership than Mexico's forces. In September 1847, American troops captured Mexico City, the capital of Mexico.",
        "Mexico was defeated in less than two years. In February 1848, the two countries signed the Treaty of Guadalupe Hidalgo to end the war.",
      ],
      questions: [
        { id: "r3q1", type: "highlight", hint: "Look in the second paragraph for three things the U.S. Army had that Mexico's forces didn't.", prompt: "Annotate it: tap the sentence that explains why the United States won.", find: ["better weapons, more supplies, and stronger leadership"], tag: "Why the U.S. won" },
        { id: "r3q2", type: "order", hint: "Find the month and year for each event in the reading, then go oldest to newest.", prompt: "Use the dates in the reading. Put these events in order from FIRST (top) to LAST (bottom).", items: ["The war begins", "Hays's Rangers fight at the Battle of Monterrey", "U.S. troops capture Mexico City", "The treaty ending the war is signed"] },
        { id: "r3q3", type: "multi", hint: "Reread the first paragraph. Three of these choices are facts from it.", prompt: "What role did the Texas Rangers play? Select ALL that are true.", options: ["They scouted for the U.S. Army", "They fought in the Battle of Monterrey", "They were led by Jack Coffee Hays", "They fought for Mexico", "They signed the peace treaty"], answer: [0, 1, 2] },
      ],
    },
    {
      kicker: "Room IV",
      title: "The Treaty",
      reading: [
        "In 1848, the United States and Mexico signed the Treaty of Guadalupe Hidalgo, which officially ended the war. Mexico gave up all claims to Texas. The Rio Grande became the official border between the United States and Mexico.",
        "The United States agreed to pay Mexico $15 million. In return, the United States gained a huge area of land called the Mexican Cession. A cession is land that one country gives up to another country.",
        "The Mexican Cession included present-day California, Nevada, and Utah, most of Arizona and New Mexico, and parts of Colorado and Wyoming. The United States now stretched from ocean to ocean.",
      ],
      questions: [
        { id: "r4q1", type: "highlight", hint: "Look for the sentence that starts with \u201cA cession is.\u201d", prompt: "Annotate it: tap the sentence that defines the word “cession.”", find: ["A cession is land that one country gives up"], tag: "Vocab: cession" },
        { id: "r4q2", type: "match", hint: "One is a treaty, one is land, one is money, and one is a river. Use the reading.", prompt: "Match each term to what it means. Tap a term, then tap its match.", pairs: [["Treaty of Guadalupe Hidalgo", "Officially ended the war"], ["Mexican Cession", "Land the U.S. gained from Mexico"], ["$15 million", "What the U.S. paid Mexico"], ["Rio Grande", "The new official border"]] },
        { id: "r4q3", type: "mc", hint: "Check the list of states in the last paragraph. Which choice is not on it?", prompt: "Which present-day state was NOT part of the Mexican Cession?", options: ["Oklahoma", "California", "Nevada", "Utah"], answer: 0 },
      ],
    },
    {
      kicker: "Room V",
      title: "The Compromise of 1850",
      reading: [
        "The new land from Mexico started a huge argument in Congress: would slavery be allowed there? Many people in northern states wanted the new land to be free. Many people in southern states wanted slavery to spread.",
        "To calm the crisis, Congress passed the Compromise of 1850. California joined the United States as a free state. Other western territories would vote to decide whether to allow slavery. Letting the people of a territory decide is called popular sovereignty.",
        "The compromise also created the Fugitive Slave Act of 1850, which made it a crime to help enslaved people who had escaped.",
        "Texas had claimed land stretching all the way to the upper Rio Grande, including Santa Fe. Texas agreed to give up parts of its western and northern land, which became part of New Mexico Territory. In return, Texas received $10 million, which helped pay off debts left over from the Republic of Texas.",
      ],
      questions: [
        { id: "r5q1", type: "highlight", hint: "Look for the dollar amount Texas received in the last paragraph.", prompt: "Annotate it: tap the sentence that shows how Texas benefited from the Compromise of 1850.", find: ["Texas received $10 million"], tag: "Texas benefits" },
        { id: "r5q2", type: "text", hint: "It's in the second paragraph, right after \u201cLetting the people of a territory decide is called.\u201d", prompt: "What is the term for letting the people of a territory vote on whether to allow slavery?", accept: ["popular sovereignty", "populer sovereignty", "popular soveriegnty", "popular sovereignity", "popular soverignty"], placeholder: "Type the term" },
        { id: "r5q3", type: "multi", hint: "Four of these are in the reading. Two are not.", prompt: "Which of these were part of the Compromise of 1850? Select ALL that apply.", options: ["California became a free state", "Western territories could vote on slavery", "The Fugitive Slave Act", "Texas received $10 million for western land", "Slavery ended everywhere in the U.S.", "Texas gained the land of New Mexico"], answer: [0, 1, 2, 3] },
      ],
    },
  ],
  // Exit ticket runs Approaches -> Meets -> Masters. "level" is only shown to the teacher.
  exit: [
    { id: "x1", level: "Approaches", type: "mc", prompt: "After the U.S.-Mexican War, what became the official border between the United States and Mexico?", options: ["The Rio Grande", "The Nueces River", "The Red River", "The Sabine River"], answer: 0 },
    { id: "x2", level: "Meets", type: "mc", prompt: "Why did fighting break out between the United States and Mexico in 1846?", options: ["Both countries claimed the land between the Nueces River and the Rio Grande, and U.S. troops moved into it.", "Mexico wanted to take back the Louisiana Purchase.", "Texas wanted to leave the United States and rejoin Mexico.", "California asked Mexico to help it become a free state."], answer: 0 },
    { id: "x3", level: "Masters", type: "response", prompt: "President Polk said Mexico \u201cshed American blood upon the American soil.\u201d How would a Mexican leader have described the same event differently, and why? Use evidence from the lab." },
  ],
};
