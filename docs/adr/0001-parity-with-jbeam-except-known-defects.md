# Parity with JBeam, except for known defects

JSBeam first reproduces the behaviour of the Java application, so that its users find their way and its results can serve as the reference for ours. Redesign comes after parity. Formulas and drawing routines follow the Java code line by line, while the code around them is restructured, because the original mixes inputs, results, selection and interaction state.

We deliberately deviate where JBeam 4.1.0 is wrong. The Java calculation stays unchanged, so these cases are excluded from the comparison with it:

- **Kinematic systems** are reported as an error. JBeam accepts them and marks the results as valid. The error names nodes that can move on their own, but no other nodes or hinges, as the choice would be arbitrary. Kinematic systems include nodes that only trusses connect to and whose rotation is not constrained: as JBeam's manual says, users have to constrain it. Hinges that let an element move on its own, such as normal force hinges at both ends, are reported with the element's name, and so are elements without length.
- **Loads do not affect modal results.** In JBeam, distributed loads leak into the stress resultants of eigenmodes.
- **A static calculation discards earlier eigenmodes.** In JBeam, "next mode" then overwrites the static results.
- **Support reactions include loads applied directly in a constrained direction**, so that reactions and loads balance. JBeam leaves these loads out, and they appear nowhere in its results.
- **Eigenmodes without mass are left out.** Rotations have no mass, so only as many eigenmodes are meaningful as there are degrees of freedom with mass. JBeam also shows the remaining ones, which consist of rounding errors.
- **Modal analysis without mass** is reported as an error. JBeam shows an infinite frequency.
- **The eigenvalue solver's tolerance is relative** to the largest eigenvalue. JBeam stops at fixed limits, which are too coarse for stiff structures: for a steel frame in N and m, it reports wrong higher frequencies, including ones that do not exist. Both of its stop conditions are affected, the limit for single matrix entries and the one for the progress of a sweep. JSBeam stops when a sweep finds no entry left above the relative tolerance. The tolerance and stop conditions can be set to JBeam's for the comparison, so the rest of the modal analysis is still checked against it.

We also deviate where a browser or today's habits call for it:

- The CLI always writes English labels and a decimal point. JBeam's CLI follows the system language for numbers and a locale file for labels.
- Special characters in labels are escaped in the HTML output. JBeam writes them as they are, so a label could break the page or run a script.
- Edits can be undone and redone.
- Results are discarded only when the model really changes, not when a properties dialog is opened and cancelled.
- Turning the mouse wheel up zooms in, around the pointer. JBeam zooms in on turning it down, around the centre of the view.
- Opening a model shows all of it. JBeam returns to a default zoom and position, where the model can be out of sight.
- "Show all" leaves equal margins with room for the support symbols, and keeps the zoom if the model has no size, as with a single node. JBeam's margins are uneven, symbols at the edge can be cut off, and a single node leads to an infinite zoom.
- Symbols and text in the drawing are 20 % larger than JBeam's, like the user interface around it. The base size is 4.8 pixels instead of 4.
- Numbers in the drawing and the status line follow the language chosen in the application. JBeam follows the system language.
- Tools that take two points also accept a drag from the first to the second, in addition to two clicks. When panning this way, the drawing follows the pointer.
- Dragging with the select tool draws a selection window. In JBeam, it does nothing.
- While an element is added, the node under the pointer is highlighted.
- Escape cancels the active tool, in addition to right-click. Without an active tool, it clears the selection.
- There are keyboard shortcuts for undo, redo, delete and save.
- All of a selected element is drawn in blue. In JBeam, its hinges stay black if it has a distributed load.
- Unsaved changes are not discarded without asking. A download counts as saving. The model being edited survives a reload.
- When several objects are edited at once, the dialog says how many change and which fields apply only to the first. Only the fields the user changed are applied to the others. JBeam copies all shared values of the first object, so constraining several nodes also gives them its loads.
- Dialogs accept a comma or a point as decimal separator. JBeam accepts only a point.
- Dialogs reject negative stiffness and warn about zero, the same rules as for files. JBeam accepts negative values and saves them, but cannot open the file again.
- Models are kept by name in the browser, and exchanged as files by upload and download, instead of being opened from and saved to disk.
- Snapped and moved coordinates are rounded to 12 digits, so that a grid of 0.1 gives 0.3 and not 0.30000000000000004. Moving keeps coordinates that have more digits than that.
- The scales of displacements and stress resultants are set automatically after a calculation, until the user enters one. JBeam's fixed defaults often make diagrams far too large or too small to see.
- After a calculation, the displacement is shown if no kind of result is switched on. In JBeam, nothing changes in the drawing.
- Distributed loads are hidden only while results are visible. JBeam also hides them without results, as soon as a kind of result is switched on.
- The information about an EB beam includes its largest and smallest deflection. JBeam shows them only for EBS beams.
- Undoing an edit brings back the results of the model. JBeam has no undo.
- A calculation can be cancelled.
- Results exported from the application follow the chosen language, for labels and numbers. If no object has a label, all of them are exported, where JBeam writes an almost empty file. For eigenmodes, the number and frequency are included.
- Results can be exported only after a calculation. JBeam then runs a static one without saying so.
- Animating shows the displacement, as nothing else moves. In JBeam, nothing happens if it is switched off.
- The number and frequency of the eigenmode stay in the status line while it is shown, with four significant digits. In JBeam, the next action replaces them, and the frequency has all digits.
- The position of the extreme deflection is found by bisection. JBeam uses the secant method, which can fail to converge and then leaves out the extreme value.
- Results of EBS beams are drawn once. JBeam draws them twice, so their half-transparent diagrams are darker than those of EB beams.
- Exported results open in a new tab with a download button. JBeam asks for a file name, writes the file and opens only HTML.
- HTML results have the style of the application, and leave out empty tables. The CLI writes the same page. It still writes JBeam's HTML with the format `html-classic`, which keeps the output comparable.
- The names of objects without a label, as used in results and messages, can be shown in the drawing. In JBeam, nothing relates them to it.
- HTML results start with a drawing of the model, so that the names in the tables make sense without it.
- If a calculation fails because of certain nodes or elements, they are selected. Selected nodes have a ring around them, as their symbols can be too small to notice the colour.
- The menu items for exporting are called "results as text" and "results as HTML". JBeam's "write to ASCII-file" and "write to HTML-file" promise a file, but JSBeam opens a tab.
- The language, English or German, is switched in the application and applies to all of it, including messages that are always English in JBeam. At first, it is the browser's.
- There is a dark mode with adjusted colours. In light mode, the drawing has JBeam's.
- JSBeam has its own manual in English and German. It is based on JBeam's, corrects mistakes there, describes the differences and has an additional chapter about keeping models.

Some parts of JBeam are not ported:

- The applet, the plugin interfaces with the lock for remote control, and "exit" have no use in a web application.
- `.jbm` files hold serialized Java objects, which only Java can read reasonably. JSBeam recognizes them and explains how to convert them to JSON with JBeam.
