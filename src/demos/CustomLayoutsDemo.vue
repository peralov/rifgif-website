<script setup lang="ts">
import { customLayoutDemo } from "../fixtures/layouts";
import { LayoutEditor, useLayoutEditor } from "../studio-ui/layouts";

const layouts = [customLayoutDemo];
const editor = useLayoutEditor(
	() => layouts,
	() => customLayoutDemo.id,
);
const { workingLayout, selectedPlacementId, selectedPlacementIds } = editor;
const initialPlacement = customLayoutDemo.placements[0];
if (initialPlacement) {
	editor.selectPlacements(new Set([initialPlacement.id]), initialPlacement.id);
}
</script>

<template>
	<div class="feature-demo__panel feature-demo__custom-layout">
		<div class="feature-demo__custom-layout-canvas">
			<LayoutEditor
				project-aspect-ratio="4:3"
				:layout="workingLayout"
				:selected-placement-id="selectedPlacementId"
				:selected-placement-ids="selectedPlacementIds"
				:disabled="false"
				@select-placements="editor.selectPlacements"
				@draw-cells="editor.drawCells"
				@update-placement="editor.updatePlacement"
			/>
		</div>
	</div>
</template>
