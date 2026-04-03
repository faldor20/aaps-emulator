/**
 * This helper is only used by the tweakpane integration, so we keep the local
 * types structural instead of taking hard runtime dependencies on optional UI
 * libraries that are not part of the replay baseline.
 */
type ResetButtonOption = {
    value: unknown
}

type BasePaneInput = {
    element: HTMLElement
    on: (eventName: string, listener: () => void) => void
    refresh?: () => void
}

type ListLikePaneInput = BasePaneInput & {
    options: ResetButtonOption[]
}

type ResettablePaneInput = BasePaneInput | ListLikePaneInput

type ResetSource = Record<string, unknown> & {
    defaults?: Record<string, unknown>
}

type Vector3Like = {
    isVector3: true
    clone?: () => Vector3Like
}

type ColorLike = {
    isColor?: true
    clone?: () => ColorLike
    toArray?: () => number[]
}

/**
 * Adds a button that resets the value of an input to its default value when clicked.
 */
export function createResetButton(
    input: ResettablePaneInput,
    key: string,
    sourceObj: ResetSource,
    el?: HTMLElement,
    callback?: () => void,
) {
    if (!input) return

    const defaultButton = createDefaultButton()
    const defaults = sourceObj.defaults ?? {}
    const targetValue = sourceObj[key] ?? defaults[key]

    if (!exists(targetValue)) throw new Error(`Key "${String(key)}" not found in source object.`)

    // Primitive defaults can be copied directly.
    if (typeof targetValue === 'number' || typeof targetValue === 'boolean') {
        addReset(targetValue)
    }

    // Non-primitive UI values may be mutable references, so clone them before storing
    // the reset target. That avoids a later tweak mutating the "default" in place.
    if (isColor(targetValue)) {
        addReset(cloneResetValue(targetValue))
    }

    if (isVector3(targetValue)) {
        addReset(cloneResetValue(targetValue))
    }

    if (hasOptions(input)) {
        const options = input.options

        if (options.length) {
            const defaultOption = options.find((option) => option.value === targetValue)

            if (defaultOption) {
                defaultButton.addEventListener('click', () => {
                    sourceObj[key] = defaultOption.value

                    // Update the select text - https://github.com/cocopon/tweakpane/issues/547
                    const select = input.element.getElementsByTagName('select')?.[0]
                    if (select) {
                        const index = options.findIndex((option) => option.value === defaultOption.value)
                        select.selectedIndex = index
                    }

                    reset(defaultOption.value)
                    resetGui()
                })
            }
        }
    }

    //* Mount the button.
    const inputEl = el ?? input.element
    inputEl.appendChild(defaultButton)

    function addReset(value: unknown) {
        defaultButton.addEventListener('click', () => {
            reset(value)
            resetGui()
        })
    }

    function reset(value: unknown) {
        if (callback) {
            callback()
            resetGui()
        } else {
            sourceObj[key] = value
        }
    }

    function resetGui() {
        setTimeout(() => {
            defaultButton.style.color = '#333'
            input.refresh?.()
        }, 10)
    }

    function createDefaultButton() {
        const btn = document.createElement('div')

        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12px" height="12px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-darkreader-inline-stroke="" style="--darkreader-inline-stroke:currentColor;"><path d="M3 2v6h6" /><path d="M21 12A9 9 0 0 0 6 5.3L3 8" /><path d="M21 22v-6h-6" /><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7" /></svg>`
        btn.style.display = 'flex'
        btn.style.alignItems = 'center'
        btn.style.justifyContent = 'center'

        btn.style.width = '1rem'
        btn.style.height = '1rem'
        btn.style.margin = 'auto'

        btn.style.color = '#333'
        btn.style.cursor = 'pointer'

        btn.style.transform = 'translateX(0.1rem)'
        btn.style.userSelect = 'none'
        btn.title = 'Reset to default'

        // Buttons only emit click, while inputs/lists emit change. Using a structural
        // guard keeps this helper decoupled from tweakpane runtime classes.
        input.on(hasRefresh(input) ? 'change' : 'click', () => {
            btn.style.color = '#aaa'
        })

        return btn
    }
}

function exists<T>(value: T | undefined): value is T {
    return typeof value !== 'undefined'
}

function hasOptions(input: ResettablePaneInput): input is ListLikePaneInput {
    return 'options' in input
}

function hasRefresh(input: ResettablePaneInput): input is BasePaneInput & { refresh: () => void } {
    return typeof input.refresh === 'function'
}

function isVector3(value: unknown): value is Vector3Like {
    return typeof value === 'object' && value !== null && 'isVector3' in value
}

function isColor(value: unknown): value is ColorLike {
    return typeof value === 'object' && value !== null && ('isColor' in value || 'toArray' in value)
}

function cloneResetValue<T>(value: T): T {
    if (typeof value === 'object' && value !== null && 'clone' in value && typeof value.clone === 'function') {
        return value.clone() as T
    }

    return structuredClone(value)
}
