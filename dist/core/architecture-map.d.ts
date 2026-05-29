import type { SGraph } from "sprotty-protocol";
import type { ArchitectureMapData } from "./schemas.js";
export interface ArchitectureMapBundle {
    source: ArchitectureMapData;
    displayMode: "architecture" | "workflow";
    sprottyModel: SGraph;
    canvas: {
        width: number;
        height: number;
    };
}
export interface ArchitectureMapBuildOptions {
    mode?: "architecture" | "workflow";
}
export declare function buildArchitectureMapBundle(data: ArchitectureMapData, options?: ArchitectureMapBuildOptions): Promise<ArchitectureMapBundle>;
