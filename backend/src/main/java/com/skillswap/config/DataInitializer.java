package com.skillswap.config;

import com.skillswap.entity.Skill;
import com.skillswap.entity.User;
import com.skillswap.repository.SkillRepository;
import com.skillswap.repository.UserRepository;
import com.skillswap.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

/**
 * Seeds dev-only demo accounts so you can immediately test login, matching,
 * 3-person circles (Alice -> Charlie -> Bob -> Alice), and email verification.
 * Disabled automatically under "prod" and "test" profiles.
 */
@Slf4j
@Configuration
@Profile("!prod & !test")
@RequiredArgsConstructor
public class DataInitializer {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final WalletService walletService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.demo.password:demo123}")
    private String demoPassword;

    @Bean
    public CommandLineRunner seedData() {
        return args -> {
            if (userRepository.count() > 0) {
                log.info("Database already seeded. Skipping...");
                return;
            }

            log.info("Seeding DEV demo accounts...");
            LocalDateTime now = LocalDateTime.now();

            User admin = createUser("admin", "admin@skillswap.local", "Admin",
                    "Platform administrator", User.Role.ADMIN, true, now);
            User alice = createUser("alice", "alice@skillswap.local", "Alice Sharma",
                    "Backend developer who loves teaching Java & React", User.Role.USER, true, now);
            User bob = createUser("bob", "bob@skillswap.local", "Bob Nair",
                    "Product designer with UX & SQL expertise", User.Role.USER, true, now);
            User charlie = createUser("charlie", "charlie@skillswap.local", "Charlie Mehta",
                    "Data engineer passionate about Python", User.Role.USER, true, now);
            User dana = createUser("dana", "dana@skillswap.local", "Dana Verma",
                    "New learner (email not yet verified)", User.Role.USER, false, now);

            // Create wallets and grant +3 signup bonus to verified demo users
            for (User u : new User[]{admin, alice, bob, charlie, dana}) {
                walletService.createWalletIfMissing(u);
                if (u.isEmailVerified() && u.getRole() == User.Role.USER) {
                    walletService.grantSignupBonusIfEligible(u.getId());
                }
            }

            // Alice: teaches Java & React, wants to learn UI/UX Design
            addSkill(alice, "Java Programming", "Programming",
                    "Core Java, Spring Boot, REST APIs", Skill.SkillLevel.EXPERT, Skill.SkillIntent.TEACH);
            addSkill(alice, "React.js", "Programming",
                    "Component-based UI development", Skill.SkillLevel.INTERMEDIATE, Skill.SkillIntent.TEACH);
            addSkill(alice, "UI/UX Design", "Design",
                    "Want to learn Figma & prototyping", Skill.SkillLevel.BEGINNER, Skill.SkillIntent.LEARN);

            // Bob: teaches UI/UX Design & SQL, wants to learn Python
            addSkill(bob, "UI/UX Design", "Design",
                    "Figma, wireframing, prototyping", Skill.SkillLevel.EXPERT, Skill.SkillIntent.TEACH);
            addSkill(bob, "SQL & Database Design", "Programming",
                    "PostgreSQL, indexing, query optimization", Skill.SkillLevel.INTERMEDIATE, Skill.SkillIntent.TEACH);
            addSkill(bob, "Python", "Programming",
                    "Want to learn automation & scripting", Skill.SkillLevel.BEGINNER, Skill.SkillIntent.LEARN);

            // Charlie: teaches Python & Data Analysis, wants to learn Java Programming
            // Circle ready: Alice -> Charlie (Java), Charlie -> Bob (Python), Bob -> Alice (UI/UX)!
            addSkill(charlie, "Python", "Programming",
                    "Python fundamentals, pandas, scripting", Skill.SkillLevel.EXPERT, Skill.SkillIntent.TEACH);
            addSkill(charlie, "Data Analysis", "Data",
                    "Charts, statistics, SQL notebooks", Skill.SkillLevel.INTERMEDIATE, Skill.SkillIntent.TEACH);
            addSkill(charlie, "Java Programming", "Programming",
                    "Want to learn Spring Boot", Skill.SkillLevel.BEGINNER, Skill.SkillIntent.LEARN);

            // Dana: unverified demo user
            addSkill(dana, "Guitar", "Music",
                    "Acoustic basics and chords", Skill.SkillLevel.INTERMEDIATE, Skill.SkillIntent.TEACH);
            addSkill(dana, "React.js", "Programming",
                    "Want to build my first web app", Skill.SkillLevel.BEGINNER, Skill.SkillIntent.LEARN);

            log.info("Demo accounts ready (DEV ONLY, password from DEMO_PASSWORD or default): admin, alice, bob, charlie, dana");
        };
    }

    private User createUser(String username, String email, String displayName,
                            String bio, User.Role role, boolean verified, LocalDateTime now) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .displayName(displayName)
                .password(passwordEncoder.encode(demoPassword))
                .bio(bio)
                .role(role)
                .emailVerified(verified)
                .emailVerifiedAt(verified ? now : null)
                .passportPublic(true)
                .build());
    }

    private void addSkill(User owner, String displayName, String category,
                          String description, Skill.SkillLevel level, Skill.SkillIntent intent) {
        skillRepository.save(Skill.builder()
                .owner(owner)
                .name(displayName.trim().toLowerCase())
                .displayName(displayName.trim())
                .category(category)
                .description(description)
                .level(level)
                .intent(intent)
                .active(true)
                .build());
    }
}
