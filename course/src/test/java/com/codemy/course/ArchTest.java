package com.codemy.course;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

class ArchTest {

    private final JavaClasses importedClasses = new ClassFileImporter()
        .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
        .importPackages("com.codemy.course");

    @Test
    void servicesAndRepositoriesShouldNotDependOnWebLayer() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.service..", "com.codemy.course.module..service..", "com.codemy.course.module..repository..")
            .should().dependOnClassesThat()
                .resideInAnyPackage("..web..")
            .because("Services and repositories should not depend on web layer")
            .check(importedClasses);
    }

    @Test
    void webLayerShouldNotDependOnRepositoriesDirectly() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module..web..")
            .should().dependOnClassesThat()
                .resideInAnyPackage("com.codemy.course.module..repository..")
            .because("Controllers and facades must delegate to usecase/service, never repository")
            .check(importedClasses);
    }

    @Test
    void learningModuleShouldNotAccessCourseInternalsDirectly() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module.learning..")
            .should().dependOnClassesThat()
                .resideInAnyPackage(
                    "com.codemy.course.module.course.repository..",
                    "com.codemy.course.module.course.service..",
                    "com.codemy.course.module.course.domain"
                )
            .because("Cross-module access must go through course.port")
            .check(importedClasses);
    }

    @Test
    void orderModuleShouldNotAccessCourseOrLearningInternalsDirectly() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module.order..")
            .should().dependOnClassesThat()
                .resideInAnyPackage(
                    "com.codemy.course.module.course.repository..",
                    "com.codemy.course.module.course.service..",
                    "com.codemy.course.module.course.domain",
                    "com.codemy.course.module.learning.repository..",
                    "com.codemy.course.module.learning.service..",
                    "com.codemy.course.module.learning.domain"
                )
            .because("Order module must communicate with course and learning through port/event only")
            .check(importedClasses);
    }

    @Test
    void courseModuleShouldNotAccessOtherModulesInternalsDirectly() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module.course..")
            .should().dependOnClassesThat()
                .resideInAnyPackage(
                    "com.codemy.course.module.learning.repository..",
                    "com.codemy.course.module.learning.service..",
                    "com.codemy.course.module.learning.domain",
                    "com.codemy.course.module.order.repository..",
                    "com.codemy.course.module.order.service..",
                    "com.codemy.course.module.order.domain",
                    "com.codemy.course.module.review.repository..",
                    "com.codemy.course.module.review.service..",
                    "com.codemy.course.module.review.domain"
                )
            .because("Course module must communicate with other modules through port/event only")
            .check(importedClasses);
    }

    @Test
    void reviewModuleShouldNotAccessOtherModulesInternalsDirectly() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module.review..")
            .should().dependOnClassesThat()
                .resideInAnyPackage(
                    "com.codemy.course.module.course.repository..",
                    "com.codemy.course.module.course.service..",
                    "com.codemy.course.module.course.domain",
                    "com.codemy.course.module.learning.repository..",
                    "com.codemy.course.module.learning.service..",
                    "com.codemy.course.module.learning.domain",
                    "com.codemy.course.module.order.."
                )
            .because("Review module must communicate with course and learning through port/event only")
            .check(importedClasses);
    }

    @Test
    void webLayerShouldNotBeTransactional() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module..web..")
            .should().beAnnotatedWith(Transactional.class)
            .because("Web layer must not manage transactions")
            .check(importedClasses);

        methods()
            .that()
                .areDeclaredInClassesThat().resideInAnyPackage("com.codemy.course.module..web..")
            .should().notBeAnnotatedWith(Transactional.class)
            .because("Web layer methods must not be @Transactional")
            .check(importedClasses);
    }

    @Test
    void policyLayerShouldNotDependOnRepositories() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module..policy..")
            .should().dependOnClassesThat()
                .resideInAnyPackage("com.codemy.course.module..repository..")
            .because("Policy layer must remain pure domain authorization without repository access")
            .check(importedClasses);
    }

    @Test
    void usecaseAndServiceShouldNotDependOnWebErrors() {
        noClasses()
            .that()
                .resideInAnyPackage("com.codemy.course.module..usecase..", "com.codemy.course.module..service..")
            .should().dependOnClassesThat()
                .resideInAnyPackage("com.codemy.course.web.rest.errors..")
            .because("Usecase and service layers must throw DomainAlertException instead of web.rest.errors")
            .check(importedClasses);
    }
}
