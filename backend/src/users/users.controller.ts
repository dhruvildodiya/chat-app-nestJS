import {
  Controller,
  Get,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { UsersService } from "./users.service";

@ApiTags("users")
@ApiBearerAuth()
@UseGuards(AuthGuard("jwt"))
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("search")
  searchByName(
    @Query("name") name: string,
    @Query("limit") limit?: string,
  ) {
    const parsedLimit = limit ? Number(limit) : 10;
    const safeLimit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), 25)
      : 10;

    return this.usersService.searchByName(name ?? "", safeLimit);
  }

  @Get("by-ids")
  findByIds(
    @Query("ids") ids: string,
  ) {
    // Expected format: comma-separated ids
    const parsedIds = typeof ids === "string"
      ? ids
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    return this.usersService.findByIds(parsedIds);
  }
}

