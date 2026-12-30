//! The words of the modes on the PFD. AOM volume 2, PDF page 516. The place of a word in its list is the number by which
//! the screens know it, 0 for none: a new word goes to the end.

/// In roll, flown or armed.
pub const LATERAL: [&str; 11] = ["", "ROL", "HDG", "VOR", "*VOR", "OS", "*OS", "LOC", "BC", "LNAV", "AZ"];
/// In pitch, flown or armed.
pub const VERTICAL: [&str; 18] = [
    "", "PIT", "VS", "FLCH", "ASEL", "ALT", "GS", "GP", "T/O", "GA", "VFLCH", "VASEL", "VALT", "VPTH", "VNAV", "AL-GS",
    "AL-GP", "AL-VN",
];

/// The number of a word.
pub fn number(words: &[&str], word: &str) -> Option<usize> {
    words.iter().position(|&one| one == word)
}
