import fs from "fs";
import { HTMLElement, parse } from "node-html-parser";
import { Stream } from "./dto/stream.js";
import path from "path";
import { SignalAspect, SignalColors, SignalIndication, SignalPlates, SignalRule, SignalRuleData, SignalTypes } from "./SignalTypes.js";

const outputFilepath = "./out";
const inputFilename = "in.html";

/* Example input (as HTML): 
<h2>406.</h2>
<p>&nbsp;</p>

<div alt="" data-embed-button="media_browser" data-entity-embed-display="media_image" data-entity-embed-display-settings="{&quot;image_style&quot;:&quot;one_quarter&quot;,&quot;image_link&quot;:&quot;&quot;}" data-entity-type="media" data-entity-uuid="671963d1-4089-44b7-ae59-ee58ce73dfe9" title="406.gif" data-langcode="en" class="embedded-entity">  <img loading="lazy" src="/sites/default/files/styles/one_quarter/public/migrated/406.gif?itok=zqy1eM-6" title="406.gif" typeof="foaf:Image" class="img-responsive" alt="">
</div>

<details open="">
<summary>Clear to Limited - Proceed, approaching next signal at LIMITED speed. </summary>

<p>1. A high mast, staggered, double aspect signal displaying yellow on the top, flashing green on the bottom.<br>
2. A high mast, staggered, double aspect signal displaying yellow on the top, green on the bottom with an ‘L’ plate on the mast.<br>
3. A high mast, inline, double aspect signal displaying yellow on the top, flashing green on the bottom.<br>
4. A high mast, inline, double aspect signal displaying yellow on the top, flashing green on the bottom with an ‘L’ plate on the mast.<br>
5. A high mast, inline triple aspect signal displaying yellow on the top, flashing green in the middle, red on the bottom.<br>
6. A high mast, inline triple aspect signal displaying yellow on the top, flashing green in the middle, red on the bottom with an ‘L’ plate on the mast.<br>
7. A high mast, inline triple aspect signal displaying green on the top, red in the middle, flashing green on the bottom.<br>
8. A double aspect, dwarf signal, displaying yellow on the top, flashing green on the bottom.<br>
9. A double aspect, dwarf signal, displaying yellow on the top, green on the bottom with an ‘L’ plate on the mast.</p>
</details>
 */

/**
 * Take the large input file and turn it into small individual rule files
 */
export function preProcessFiles() {
    // Some aspect descriptions have a
    // <!--<p>
    // Clear - Proceed.
    // </p>-->
    // So we uncomment it we may want to use it
    const rawHtml = fs.readFileSync(inputFilename).toString().replaceAll("<!--", "").replaceAll("-->", "");
    const root = parse(rawHtml, { comment: true });
    const stream = new Stream(root.children);

    while (!stream.eof()) {
        // First element is the rule number
        const header = stream.next().innerHTML;
        const remaining = stream.readUntil((e) => e.rawTagName == "h2", false);

        fs.writeFileSync(
            path.join(outputFilepath, "html", `${header.replaceAll(".", "")}.html`),
            remaining
                .filter((e) => e.rawTagName == "details") // The details tag have actually relevant text data to parse
                .map((e) => e.outerHTML) // We care about all the actual HTML (not parsed), including the parent itself (outer HTML)
                .join("\n\n") // Empty lines for clarity reading it and debugging
        );
    }
}

/**
 * Parse each file individually, first function call
 */
export function processRules() {
    const files = fs.readdirSync(path.join(outputFilepath, "html"));

    const rules: SignalRule[] = [];
    for (const filename of files) {
        const rawHtml = fs.readFileSync(path.join(outputFilepath, "html", filename)).toString();
        const root = parse(rawHtml);

        // Rule names are "405."
        const rule = splitStringFully(filename.trim(), ".", 1)[0];
        rules.push(new SignalRule(parseRule(rule, root)));
    }

    console.log("Rules:", rules.length);
    console.log(
        "Individual aspect variants: ",
        rules.map((rule) => rule.aspectVariants.length).reduce((prev, curr) => prev + curr, 0)
    );
    console.log("Rules with 3 bulb indications: ", rules.filter((rule) => rule.aspectVariants.some((variant) => variant.bulbs.length == 3)).length);
    console.log(
        "Individual aspect varaiants with 3 bulb indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.bulbs.length == 3))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.bulbs.length == 3).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log(
        "Rules with 2 bulb high mast indications: ",
        rules.filter((rule) => rule.aspectVariants.some((variant) => variant.mastType != SignalTypes.Dwarf && variant.bulbs.length == 2)).length
    );
    console.log(
        "Individual aspect varaiants with 2 bulb high mast indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.mastType != SignalTypes.Dwarf && variant.bulbs.length == 2))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.mastType != SignalTypes.Dwarf && variant.bulbs.length == 2).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log(
        "Rules with 2 bulb staggered indications: ",
        rules.filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Staggered && variant.bulbs.length == 2)).length
    );
    console.log(
        "Individual aspect varaiants with 2 bulb staggered indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Staggered && variant.bulbs.length == 2))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.mastType == SignalTypes.Staggered && variant.bulbs.length == 2).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log(
        "Rules with 2 bulb inline indications: ",
        rules.filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Inline && variant.bulbs.length == 2)).length
    );
    console.log(
        "Individual aspect varaiants with 2 bulb inline indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Inline && variant.bulbs.length == 2))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.mastType == SignalTypes.Inline && variant.bulbs.length == 2).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log("Rules with 1 bulb indications: ", rules.filter((rule) => rule.aspectVariants.some((variant) => variant.bulbs.length == 1)).length);
    console.log(
        "Individual aspect varaiants with 1 bulb indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.bulbs.length == 1))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.bulbs.length == 1).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log(
        "Rules with 2 bulb dwarf indications: ",
        rules.filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 2)).length
    );
    console.log(
        "Individual aspect varaiants with 2 bulb dwarf indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 2))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 2).length)
            .reduce((prev, curr) => prev + curr, 0)
    );
    console.log(
        "Rules with 1 bulb dwarf indications: ",
        rules.filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 1)).length
    );
    console.log(
        "Individual aspect varaiants with 1 bulb dwarf indications: ",
        rules
            .filter((rule) => rule.aspectVariants.some((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 1))
            .map((rule) => rule.aspectVariants.filter((variant) => variant.mastType == SignalTypes.Dwarf && variant.bulbs.length == 1).length)
            .reduce((prev, curr) => prev + curr, 0)
    );

    fs.writeFileSync(
        path.join(outputFilepath, "signals.json"),
        JSON.stringify(
            rules.map((rule) => rule.toHumanReadableEnums()),
            null,
            "\t"
        )
    );
}

/**
 * Process singular rule from string
 */
function parseRule(rule: string, root: HTMLElement): SignalRuleData {
    const details = root.getElementsByTagName("details")[0]; // Everything is under the details object
    // ["Clear to Limited ", " Proceed, approaching next signal at LIMITED speed. "
    // prettier-ignore
    const [shortInstruction, longInstruction] = 
        splitStringFully(
            details.getElementsByTagName("summary")[0].innerHTML // The instructions are under the summary object
            , "-", 1) // The instructions are mapped as "Short instruction - Long instruction"
        .map((e) => e.trim());

    // console.log(`${rule}. ${shortInstruction} - ${longInstruction}`);
    // console.log(`${rule}. ${shortInstruction}`);

    // ["Clear ", " Limited "]
    const [indicationAtThisSignalString, indicationAtNextSignalString] = splitStringFully(shortInstruction.toLowerCase(), " to ", 1);
    const advanceSignal = indicationAtThisSignalString.includes("advance");
    const indicationAtThisSignal = parseIndication(indicationAtThisSignalString);
    const indicationAtNextSignal = indicationAtNextSignalString == undefined ? undefined : parseIndication(indicationAtNextSignalString);

    const aspects = details
        .getElementsByTagName("p")[0] // The paragraph contains detailed descriptions of the signals
        .innerHTML.split("<br>") // Each signal description alternative is separated by a new line
        .map((e) => parseSignalDescription(e.trim()));

    return {
        ruleNumber: rule,
        ruleShortDescription: shortInstruction,
        ruleLongDescription: longInstruction,
        aspectVariants: aspects,
        advanceSignal: advanceSignal,
        indicationAtSignal: indicationAtThisSignal,
        indicationAtNextSignal: indicationAtNextSignal
    };
}

function parseIndication(str: string): SignalIndication {
    if (str.includes("clear")) {
        return SignalIndication.Clear;
    } else if (str.includes("limited")) {
        return SignalIndication.Limited;
    } else if (str.includes("medium")) {
        return SignalIndication.Medium;
    } else if (str.includes("diverging")) {
        return SignalIndication.Diverging;
    } else if (str.includes("slow")) {
        return SignalIndication.Slow;
    } else if (str.includes("restricting")) {
        return SignalIndication.Restricting;
    } else if (str.includes("stop and proceed")) {
        return SignalIndication.StopAndProceed;
    } else if (str.includes("stop")) {
        return SignalIndication.Stop;
    } else if (str.includes("siding")) {
        return SignalIndication.TakeSiding;
    }

    throw new Error("Invalid indication.");
}

/**
 * Parse singular aspect (signal description alternative meaning one set rule)
 */
function parseSignalDescription(str: string): SignalAspect {
    // Example of a signal description:
    // 2. A high mast, staggered, double aspect signal displaying yellow on the top, green on the bottom with an ‘L’ plate on the mast.
    if (!str.includes("displaying")) {
        throw new Error("Invalid aspect - Signal physical description does not contain the word 'displaying'");
    }
    // General description: Physical shape, bulb count, staggerred or inline and dwarf or not.
    // Full aspect: Colors and plates
    // -> ["2. A high mast, staggered, double aspect signal ", " yellow on the top, green on the bottom with an ‘L’ plate on the mast."]
    const [generalDescription, fullAspectString] = splitStringFully(str, "displaying", 1);

    // Aspect: Color description of lit bulbs on the signal with their positions
    // Signs: sign description, blank if it has no sign (undefined on assignment).
    // -> [" yellow on the top, green on the bottom ", " an ‘L’ plate on the mast."]
    const [aspectString, signsString] = splitStringFully(fullAspectString, "with", 1);
    const aspect = aspectString.split(",").map((b) => parseBulb(b)); // All bulb descriptions are split by a comma, god bless the oxford comma (not quite an oxford comma)
    const sign = signsString == undefined ? SignalPlates.None : parseSign(signsString);

    const description = generalDescription.toLowerCase();
    const dwarf = description.includes("dwarf");
    const staggered = description.includes("staggered");

    let bulbCount: number;
    let mastType: SignalTypes;
    if (description.includes("single")) {
        bulbCount = 1;
    } else if (description.includes("double")) {
        bulbCount = 2;
    } else if (description.includes("triple")) {
        bulbCount = 3;
    } else {
        throw new Error("Invalid aspect - Bulb count was not valid.");
    }

    if (bulbCount != aspect.length) {
        throw new Error("Invalid aspect - Size does not match with description length.");
    }

    if (dwarf) {
        if (bulbCount == 3) {
            throw new Error("Invalid aspect - Signal is marked as dwarf but has a 3 bulb description.");
        }
        mastType = SignalTypes.Dwarf;
    } else if (staggered) {
        if (bulbCount != 2) {
            throw new Error("Invalid aspect - Signal is marked as staggerred but does not have a 2 bulb description.");
        }
        mastType = SignalTypes.Staggered;
    } else {
        mastType = SignalTypes.Inline;
    }

    return {
        bulbs: aspect,
        mastType: mastType,
        plate: sign
    };
}

/**
 * Parse singular bulb in aspect
 */
function parseBulb(str: string): { color: SignalColors; flashing: boolean } {
    // " yellow on the top"
    str = str.toLowerCase();

    const flashing = str.includes("flashing");
    if (str.toLowerCase().includes("red")) {
        return { color: SignalColors.Red, flashing };
    } else if (str.toLowerCase().includes("yellow")) {
        return { color: SignalColors.Yellow, flashing };
    } else if (str.toLowerCase().includes("green")) {
        return { color: SignalColors.Green, flashing };
    } else {
        throw new Error("Invalid bulb - No valid bulb color found");
    }
}

const leftQuotationMark = "\u2018";
const rightQuotationMark = "\u2019";

/**
 * Parse a singular sign on a signal description
 */
function parseSign(str: string): SignalPlates {
    // str: " an ‘L’ plate on the mast."
    str = str.toLowerCase();

    if (!str.toLowerCase().includes("plate")) {
        throw new Error("Invalid aspect - Expected plate but found none (missing word 'plate')");
    }

    if (str.includes(`${leftQuotationMark}dv${rightQuotationMark}`) || str.includes("'dv'")) {
        return SignalPlates.Diverging;
    } else if (str.includes(`${leftQuotationMark}l${rightQuotationMark}`) || str.includes("'l'")) {
        return SignalPlates.Limited;
    } else if (str.includes(`${leftQuotationMark}a${rightQuotationMark}`) || str.includes("'a'")) {
        return SignalPlates.Absolute;
    } else if (str.includes(`${leftQuotationMark}r${rightQuotationMark}`) || str.includes("'r'")) {
        return SignalPlates.Restricting;
    } else {
        throw new Error("Invalid aspect - Expected plate but found none (no valid sign description)");
    }
}

/**
 * Splits a string without discarding the remainder after the last split
 * @param str String to split
 * @param searchString String to find and use as the split point
 * @param limit Number of times we split (return array will be this number + 1 long)
 * @returns Split string
 */
export function splitStringFully(str: string, searchString: string, limit = -1): string[] {
    if (limit == -1) {
        return str.split(searchString);
    }

    const out: string[] = [];
    let count = 0;
    let remainingString = str;
    while (true) {
        if (++count > limit) {
            out.push(remainingString);
            break;
        }

        const index = remainingString.indexOf(searchString);
        if (index == -1) {
            out.push(remainingString);
            break;
        }

        out.push(remainingString.substring(0, index));
        remainingString = remainingString.substring(index + searchString.length);
    }

    return out;
}
