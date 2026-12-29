"""Fixed settings for the readout. Changing any of these changes the method."""

# Registry taxonomy codes per specialty, confirmed against live Colorado
# registry records on 2026-12-28.
SPECIALTY_CODES = {
    "pediatrics": ("208000000X", "363LP0200X"),
    "womens_care": ("207V00000X", "207VG0400X", "207VX0000X", "363LX0001X", "363LW0102X", "367A00000X"),
    "primary_care": ("207Q00000X", "207R00000X", "208D00000X", "363LF0000X", "363LP2300X", "363LA2200X"),
    "endocrinology": ("207RE0101X", "2080P0205X"),
}

# The ten search locations, in draw order.
ZIPS = (("80204", "Denver"), ("80010", "Aurora"), ("80909", "Colorado Springs"), ("81001", "Pueblo"),
        ("80521", "Fort Collins"), ("80631", "Greeley"), ("81501", "Grand Junction"), ("81301", "Durango"),
        ("81101", "Alamosa"), ("80751", "Sterling"))

# Search radius in miles, widened in this order until the list reaches the month's position.
RADIUS_LADDER = (10, 30, 50, 100)

# The month whose draw uses result position 1.
FIRST_MONTH = "2027-01"

# The smallest group of listings a figure may rest on. Smaller groups are not published.
MIN_GROUP = 10
