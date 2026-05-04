export enum SignalColors {
    Green,
    Yellow,
    Red
}

export enum SignalPlates {
    None = 0,
    DV = 1,
    Diverging = DV,
    L = 2,
    Limited = L,
    A = 3,
    Absolute = A,
    R = 4,
    Restricting = R
}

export enum SignalTypes {
    Inline,
    Staggered,
    Dwarf
}

export enum SignalIndication {
    Stop, // Stop
    StopAndProceed,
    TakeSiding,
    // Reduced, // Being able to stop within half-range of visibility distance
    Restricting, // Being able to stop of obstacle, within half-range of visibility distance, improprerly lined switch, broken rails and not exceeding SLOW speed.
    // Turnout, // 15 miles per hour, default speed indication when unspecified
    Slow, // 15 miles per hour (24 km/h)
    Diverging, // 25 miles per hour, upgraded SLOW speed (40 kmm/h)
    Medium, // 30 miles per hour (48 km/h)
    Limited, // 45 miles per hour, upgraded MEDIUM speed (72 km/h)
    Clear // Track speed
}

export interface SignalBulb {
    color: SignalColors;
    flashing: boolean;
}

export interface SignalAspect {
    bulbs: SignalBulb[];
    mastType: SignalTypes;
    plate: SignalPlates;
}

export const indicationsToHumanReadable: Record<SignalIndication, string> = {
    [SignalIndication.Stop]: "Stop",
    [SignalIndication.StopAndProceed]: "StopAndProceed",
    [SignalIndication.TakeSiding]: "TakeSiding",
    [SignalIndication.Restricting]: "Restricting",
    [SignalIndication.Slow]: "Slow",
    [SignalIndication.Diverging]: "Diverging",
    [SignalIndication.Medium]: "Medium",
    [SignalIndication.Limited]: "Limited",
    [SignalIndication.Clear]: "Clear"
};

export const platesToHumanReadable: Record<SignalPlates, string> = {
    [SignalPlates.None]: "",
    [SignalPlates.DV]: "DV",
    [SignalPlates.L]: "L",
    [SignalPlates.A]: "A",
    [SignalPlates.R]: "R"
};

export const colorsToHumanReadable: Record<SignalColors, string> = {
    [SignalColors.Green]: "Green",
    [SignalColors.Yellow]: "Yellow",
    [SignalColors.Red]: "Red"
};

export const mastTypeToHumanReadable: Record<SignalTypes, string> = {
    [SignalTypes.Inline]: "Inline",
    [SignalTypes.Staggered]: "Staggered",
    [SignalTypes.Dwarf]: "Dwarf"
};

export interface SignalRuleData {
    ruleNumber: string;
    ruleShortDescription: string;
    ruleLongDescription: string;
    aspectVariants: SignalAspect[];
    advanceSignal: boolean;
    indicationAtSignal: SignalIndication;
    indicationAtNextSignal: SignalIndication | undefined;
}

export class SignalRule implements SignalRuleData {
    public ruleNumber: string;
    public ruleShortDescription: string;
    public ruleLongDescription: string;
    public aspectVariants: SignalAspect[];
    public advanceSignal: boolean;
    public indicationAtSignal: SignalIndication;
    public indicationAtNextSignal: SignalIndication | undefined;

    constructor(signalRule: SignalRuleData) {
        this.ruleNumber = signalRule.ruleNumber;
        this.ruleShortDescription = signalRule.ruleShortDescription;
        this.ruleLongDescription = signalRule.ruleLongDescription;
        this.aspectVariants = signalRule.aspectVariants;
        this.advanceSignal = signalRule.advanceSignal;
        this.indicationAtNextSignal = signalRule.indicationAtNextSignal;
        this.indicationAtSignal = signalRule.indicationAtSignal;
    }

    public toHumanReadableEnums() {
        return {
            ruleNumber: this.ruleNumber,
            ruleShortDescription: this.ruleShortDescription,
            ruleLongDescription: this.ruleLongDescription,
            advanceSignal: this.advanceSignal,
            indicationAtSignal: indicationsToHumanReadable[this.indicationAtSignal],
            indicationAtNextSignal: this.indicationAtNextSignal == undefined ? "" : indicationsToHumanReadable[this.indicationAtNextSignal],
            aspectVariants: this.aspectVariants.map((variant) => this.aspectVariantToHumanReadableEnum(variant))
        };
    }

    private aspectVariantToHumanReadableEnum(variant: SignalAspect) {
        return {
            mastType: mastTypeToHumanReadable[variant.mastType],
            plate: platesToHumanReadable[variant.plate],
            bulbs: variant.bulbs.map((bulb) => this.bulbToHumanReadableEnum(bulb))
        };
    }

    private bulbToHumanReadableEnum(bulb: SignalBulb) {
        return {
            color: colorsToHumanReadable[bulb.color],
            flashing: bulb.flashing
        };
    }

    public fullRuleName() {
        return `${this.ruleNumber}. ${this.humanReadableInstruction()}`;
    }

    public humanReadableInstruction() {
        return `${this.ruleShortDescription} - ${this.ruleLongDescription}`;
    }

    public aspectsByImportance(): SignalAspect[] {
        const variants = [...this.aspectVariants];
        variants.sort((a, b) => a.mastType - b.mastType); // Inline signals come before staggered (ABS) ones and before dwarf signals.
        variants.sort((a, b) => {
            // Higher number of bulbs comes first, then their colors (green > yellow > red)
            if (a.bulbs.length != b.bulbs.length) {
                return a.bulbs.length - b.bulbs.length;
            }

            const size = a.bulbs.length;
            if (size == 1 || a.bulbs[0].color != b.bulbs[0].color) {
                return a.bulbs[0].color - b.bulbs[0].color;
            } else if (size == 2 || a.bulbs[1].color != b.bulbs[1].color) {
                return a.bulbs[1].color - b.bulbs[1].color;
            } else {
                return a.bulbs[2].color - b.bulbs[2].color;
            }
        });
        variants.sort((a, b) => a.plate - b.plate); // Signals with no plates come before signals with plates.
        return variants;
    }

    public mainAspect(): SignalAspect {
        return this.aspectsByImportance()[0];
    }

    public dwarfMainAspect(): SignalAspect | undefined {
        const variants = this.aspectsByImportance().filter((variant) => variant.mastType == SignalTypes.Dwarf);
        if (variants.length == 0) {
            return undefined;
        }
        return variants[0];
    }
}
