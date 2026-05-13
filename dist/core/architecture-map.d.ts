import type { SGraph } from "sprotty-protocol";
import type { ArchitectureMapData } from "./schemas.js";
export interface ArchitectureMapBundle {
    source: ArchitectureMapData;
    sprottyModel: SGraph;
    canvas: {
        width: number;
        height: number;
    };
}
export declare function buildArchitectureMapBundle(data: ArchitectureMapData): Promise<ArchitectureMapBundle>;
