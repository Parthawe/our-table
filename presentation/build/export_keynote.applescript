-- Export a .pptx to PDF and per-slide PNGs with Keynote.
-- osascript export_keynote.applescript /abs/deck.pptx /abs/out.pdf /abs/png-folder
on run argv
	set deckPath to POSIX file (item 1 of argv)
	set pdfPath to POSIX file (item 2 of argv)
	set pngFolder to POSIX file (item 3 of argv)
	tell application "Keynote"
		set doc to open deckPath
		delay 2
		export doc to pdfPath as PDF with properties {PDF image quality:Best}
		export doc to pngFolder as slide images with properties {image format:PNG, skipped slides:true}
		close doc saving no
	end tell
end run
