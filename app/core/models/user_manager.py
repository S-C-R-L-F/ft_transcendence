from django.contrib.auth.base_user import BaseUserManager


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, username, password=None, **extra_fields):
        if not email:
            raise ValueError("L'adresse email est obligatoire.")

        if not username:
            raise ValueError("Le nom d'utilisateur est obligatoire.")

        # Normalize the email to lowercase
        email = self.normalize_email(email).lower()

        user = self.model(
            email=email,
            username=username,
            **extra_fields,
        )

        # Always hash the password with Django
        user.set_password(password)
        user.save(using=self._db)

        return user

    def create_superuser(self, email, username, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Un superutilisateur doit avoir is_staff=True.")

        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Un superutilisateur doit avoir is_superuser=True.")

        return self.create_user(
            email=email,
            username=username,
            password=password,
            **extra_fields,
        )