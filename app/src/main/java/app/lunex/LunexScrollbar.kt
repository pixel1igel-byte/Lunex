package app.lunex

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/**
 * Persistent, draggable scrollbar for a regular vertical scroll area.
 * It is only composed while the content actually exceeds the viewport.
 */
@Composable
internal fun LunexVerticalScrollbar(
    scrollState: ScrollState,
    modifier: Modifier = Modifier
) {
    val maxScroll = scrollState.maxValue
    if (maxScroll <= 0) return

    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    BoxWithConstraints(modifier = modifier.width(12.dp).fillMaxHeight()) {
        val trackHeight = with(density) { maxHeight.toPx() }.coerceAtLeast(1f)
        val minThumb = with(density) { 28.dp.toPx() }
        val viewport = scrollState.viewportSize.coerceAtLeast(1)
        val thumbHeight = (trackHeight * viewport.toFloat() / (viewport + maxScroll).toFloat())
            .coerceIn(minThumb.coerceAtMost(trackHeight), trackHeight)
        val thumbTop = ((trackHeight - thumbHeight) * scrollState.value.toFloat() / maxScroll)
            .coerceIn(0f, (trackHeight - thumbHeight).coerceAtLeast(0f))

        Canvas(
            Modifier.fillMaxSize().pointerInput(scrollState, maxScroll, trackHeight, thumbHeight) {
                detectVerticalDragGestures { change, dragAmount ->
                    change.consume()
                    val scrollDelta = (
                        dragAmount / (trackHeight - thumbHeight).coerceAtLeast(1f) * maxScroll
                    ).roundToInt()
                    scope.launch {
                        scrollState.scrollTo((scrollState.value + scrollDelta).coerceIn(0, maxScroll))
                    }
                }
            }
        ) {
            drawRoundRect(
                color = Color.White.copy(alpha = 0.12f),
                cornerRadius = CornerRadius(size.width / 2f)
            )
            drawRoundRect(
                color = Color(0xFFB56BFF).copy(alpha = 0.94f),
                topLeft = Offset(0f, thumbTop),
                size = Size(size.width, thumbHeight),
                cornerRadius = CornerRadius(size.width / 2f)
            )
        }
    }
}

/**
 * Persistent, draggable scrollbar for LazyColumn. Item size is estimated from
 * visible rows so the thumb follows the list without requiring a second layout.
 */
@Composable
internal fun LunexLazyScrollbar(
    listState: LazyListState,
    modifier: Modifier = Modifier
) {
    val layout = listState.layoutInfo
    val visibleItems = layout.visibleItemsInfo
    val totalItems = layout.totalItemsCount
    if ((!listState.canScrollBackward && !listState.canScrollForward) || totalItems == 0 || visibleItems.isEmpty()) return

    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    BoxWithConstraints(modifier = modifier.width(12.dp).fillMaxHeight()) {
        val trackHeight = with(density) { maxHeight.toPx() }.coerceAtLeast(1f)
        val minThumb = with(density) { 28.dp.toPx() }
        val viewportHeight = layout.viewportSize.height.toFloat().coerceAtLeast(1f)
        val averageItemHeight = visibleItems.sumOf { it.size }.toFloat() / visibleItems.size
        val estimatedContentHeight = (averageItemHeight * totalItems).coerceAtLeast(viewportHeight)
        val thumbHeight = (trackHeight * viewportHeight / estimatedContentHeight)
            .coerceIn(minThumb.coerceAtMost(trackHeight), trackHeight)
        val maxIndex = (totalItems - 1).coerceAtLeast(1)
        val estimatedScroll = listState.firstVisibleItemIndex * averageItemHeight + listState.firstVisibleItemScrollOffset
        val scrollRange = (estimatedContentHeight - viewportHeight).coerceAtLeast(1f)
        val progress = (estimatedScroll / scrollRange).coerceIn(0f, 1f)
        val thumbTop = ((trackHeight - thumbHeight) * progress).coerceIn(0f, (trackHeight - thumbHeight).coerceAtLeast(0f))

        Canvas(
            Modifier.fillMaxSize().pointerInput(listState, totalItems, trackHeight, thumbHeight, maxIndex) {
                detectVerticalDragGestures { change, dragAmount ->
                    change.consume()
                    val itemDelta = (
                        dragAmount / (trackHeight - thumbHeight).coerceAtLeast(1f) * maxIndex
                    ).roundToInt()
                    scope.launch {
                        listState.scrollToItem((listState.firstVisibleItemIndex + itemDelta).coerceIn(0, totalItems - 1))
                    }
                }
            }
        ) {
            drawRoundRect(
                color = Color.White.copy(alpha = 0.12f),
                cornerRadius = CornerRadius(size.width / 2f)
            )
            drawRoundRect(
                color = Color(0xFFB56BFF).copy(alpha = 0.94f),
                topLeft = Offset(0f, thumbTop),
                size = Size(size.width, thumbHeight),
                cornerRadius = CornerRadius(size.width / 2f)
            )
        }
    }
}
