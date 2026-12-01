package org.openelisglobal.microbiology.service;

import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;
import org.openelisglobal.internationalization.MessageUtil;
import org.openelisglobal.microbiology.dao.MicroBreakpointRuleDAO;
import org.openelisglobal.microbiology.valueholder.MicroAstReading;
import org.openelisglobal.microbiology.valueholder.MicroBreakpointRule;

public final class MicroBreakpointSite {
    private MicroBreakpointSite() {
    }

    public static String of(MicroAstReading reading, MicroBreakpointRuleDAO rules) {
        return reading.getOverrideInterpretation() != null || reading.getBreakpointRuleId() == null ? null
                : rules.get(reading.getBreakpointRuleId()).map(MicroBreakpointRule::getSiteOfInfection).orElse(null);
    }

    public static String key(String site) {
        return "microbiology.breakpoint.site."
                + site.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "_").replaceAll("^_|_$", "");
    }

    public static String label(String sites) {
        return sites == null ? null
                : Arrays.stream(sites.split(",")).map(String::trim).filter(site -> !site.isEmpty())
                        .map(site -> MessageUtil.getMessageOrDefault(key(site), null, site))
                        .collect(Collectors.joining(", "));
    }
}
